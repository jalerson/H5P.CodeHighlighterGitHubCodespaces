import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Agrupa e resume notas de estudantes usando records e streams (Java 17+). */
public class Main {

    record Estudante(String nome, String turma, double nota) {
        boolean aprovado() {
            return nota >= 6.0;
        }
    }

    public static void main(String[] args) {
        List<Estudante> estudantes = List.of(
            new Estudante("Ana", "TSI-1", 8.5),
            new Estudante("Bruno", "TSI-1", 5.0),
            new Estudante("Carla", "TSI-2", 9.2),
            new Estudante("Davi", "TSI-2", 6.8),
            new Estudante("Elisa", "TSI-2", 4.3)
        );

        Map<String, Double> mediaPorTurma = estudantes.stream()
            .collect(Collectors.groupingBy(Estudante::turma,
                Collectors.averagingDouble(Estudante::nota)));

        mediaPorTurma.forEach((turma, media) ->
            System.out.printf("Média da turma %s: %.2f%n", turma, media));

        estudantes.stream()
            .filter(Estudante::aprovado)
            .sorted(Comparator.comparingDouble(Estudante::nota).reversed())
            .forEach(e -> System.out.printf("Aprovado(a): %s (%.1f)%n", e.nome(), e.nota()));
    }
}
