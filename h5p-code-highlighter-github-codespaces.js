var H5P = H5P || {};

/**
 * H5P.CodeHighlighterGitHubCodespaces
 *
 * Wraps H5P.CodeHighlighter and adds an "Open in GitHub Codespaces" button
 * that points to https://codespaces.new/<owner>/<repo>.
 */
H5P.CodeHighlighterGitHubCodespaces = (function ($, EventDispatcher) {
  'use strict';

  const BADGE_URL = 'https://github.com/codespaces/badge.svg';
  const CODESPACES_BASE_URL = 'https://codespaces.new/';
  const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

  const DEFAULTS = {
    codespaces: {
      repository: '',
      branch: '',
      devcontainerPath: '',
      quickstart: true,
      command: '',
      position: 'below'
    },
    l10n: {
      openLabel: 'Open in GitHub Codespaces',
      newTabNotice: '(opens in a new tab)',
      commandLabel: 'In the codespace terminal, run:',
      copyLabel: 'Copy',
      copiedLabel: 'Copied!'
    }
  };

  /**
   * Builds the codespaces.new URL.
   *
   * @param {object} codespaces Codespaces parameters (see semantics.json).
   * @returns {string|null} The URL, or null when the repository is invalid.
   */
  function buildCodespacesUrl(codespaces) {
    const repository = (codespaces.repository || '').trim();
    if (!REPOSITORY_PATTERN.test(repository)) {
      return null;
    }

    let url = CODESPACES_BASE_URL + repository;

    const branch = (codespaces.branch || '').trim();
    if (branch) {
      url += '/tree/' + branch.split('/').map(encodeURIComponent).join('/');
    }

    const query = [];
    if (codespaces.quickstart) {
      query.push('quickstart=1');
    }
    const devcontainerPath = (codespaces.devcontainerPath || '').trim();
    if (devcontainerPath) {
      query.push('devcontainer_path=' + encodeURIComponent(devcontainerPath));
    }

    return query.length ? url + '?' + query.join('&') : url;
  }

  /**
   * Copies text to the clipboard, falling back to execCommand when the
   * Clipboard API is unavailable (e.g. iframes without clipboard-write).
   *
   * @param {string} text
   * @returns {Promise<void>}
   */
  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      }
      catch (error) {
        reject(error);
      }
      finally {
        document.body.removeChild(textarea);
      }
    });
  }

  /**
   * @class
   * @param {object} params Content parameters (see semantics.json).
   * @param {number} contentId
   * @param {object} [extras]
   */
  function CodeHighlighterGitHubCodespaces(params, contentId, extras) {
    EventDispatcher.call(this);

    this.params = $.extend(true, {}, DEFAULTS, params);
    this.contentId = contentId;
    this.extras = extras || {};

    this.codeInstance = (this.params.code && this.params.code.library)
      ? H5P.newRunnable(this.params.code, contentId, undefined, true, { parent: this })
      : null;
  }

  CodeHighlighterGitHubCodespaces.prototype = Object.create(EventDispatcher.prototype);
  CodeHighlighterGitHubCodespaces.prototype.constructor = CodeHighlighterGitHubCodespaces;

  /**
   * @returns {string|null} The codespaces.new URL for this content.
   */
  CodeHighlighterGitHubCodespaces.prototype.getCodespacesUrl = function () {
    return buildCodespacesUrl(this.params.codespaces);
  };

  /**
   * Builds the button bar (Codespaces link + optional run command).
   *
   * @returns {jQuery}
   */
  CodeHighlighterGitHubCodespaces.prototype.buildRunBar = function () {
    const self = this;
    const l10n = this.params.l10n;
    const $bar = $('<div>', { 'class': 'h5p-chgc-run' });

    const url = this.getCodespacesUrl();
    if (!url) {
      return $bar;
    }

    // target=_blank is required: Codespaces cannot be loaded inside the H5P iframe.
    const $link = $('<a>', {
      'class': 'h5p-chgc-button',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': l10n.openLabel + ' ' + l10n.newTabNotice
    }).appendTo($bar);

    $('<img>', {
      src: BADGE_URL,
      alt: l10n.openLabel,
      height: 32
    }).on('load', function () {
      self.trigger('resize');
    }).on('error', function () {
      // Badge blocked/offline: fall back to a plain text button.
      $link.addClass('h5p-chgc-button-text').empty().text(l10n.openLabel);
      self.trigger('resize');
    }).appendTo($link);

    const command = (this.params.codespaces.command || '').trim();
    if (command) {
      const $command = $('<div>', { 'class': 'h5p-chgc-command' }).appendTo($bar);
      $('<span>', { 'class': 'h5p-chgc-command-label', text: l10n.commandLabel }).appendTo($command);
      $('<code>', { text: command }).appendTo($command);

      const $copy = $('<button>', {
        type: 'button',
        'class': 'h5p-chgc-copy',
        text: l10n.copyLabel
      }).appendTo($command);

      const $status = $('<span>', {
        'class': 'h5p-chgc-copy-status',
        role: 'status',
        'aria-live': 'polite'
      }).appendTo($command);

      $copy.on('click', function () {
        copyToClipboard(command).then(function () {
          $status.text(l10n.copiedLabel);
          setTimeout(function () {
            $status.text('');
          }, 2000);
        }).catch(function () {
          $status.text('');
        });
      });
    }

    return $bar;
  };

  /**
   * Called by the H5P framework to insert the content into the page.
   *
   * @param {jQuery} $container
   */
  CodeHighlighterGitHubCodespaces.prototype.attach = function ($container) {
    const self = this;

    $container.addClass('h5p-code-highlighter-github-codespaces').empty();

    const $runBar = this.buildRunBar();
    const $code = $('<div>', { 'class': 'h5p-chgc-code' });

    if (this.params.codespaces.position === 'above') {
      $container.append($runBar, $code);
    }
    else {
      $container.append($code, $runBar);
    }

    if (this.codeInstance) {
      this.codeInstance.attach($code);
      H5P.on(this.codeInstance, 'resize', function () {
        self.trigger('resize');
      });
    }

    this.trigger('resize');
  };

  /**
   * @returns {string} Content title (used by H5P reports/containers).
   */
  CodeHighlighterGitHubCodespaces.prototype.getTitle = function () {
    const metadata = this.extras.metadata || {};
    return H5P.createTitle(metadata.title || 'Code Highlighter + GitHub Codespaces');
  };

  // Exposed for unit tests.
  CodeHighlighterGitHubCodespaces.buildCodespacesUrl = buildCodespacesUrl;

  return CodeHighlighterGitHubCodespaces;
})(H5P.jQuery, H5P.EventDispatcher);
