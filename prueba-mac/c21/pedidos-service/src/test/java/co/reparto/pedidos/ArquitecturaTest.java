package co.reparto.pedidos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption.DoNotIncludeTests;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;
import org.springframework.data.repository.Repository;
import org.springframework.web.bind.annotation.RestController;

@AnalyzeClasses(packages = "co.reparto.pedidos", importOptions = DoNotIncludeTests.class)
class ArquitecturaTest {

    // Cada carpeta es un trozo: ninguno puede terminar dependiendo de sí mismo dando la vuelta
    @ArchTest
    static final ArchRule sinCiclosEntrePaquetes =
            slices().matching("co.reparto.pedidos.(*)..").should().beFreeOfCycles();

    // Un controlador habla con servicios; la base de datos no es asunto suyo
    @ArchTest
    static final ArchRule controladoresSinRepositorios =
            noClasses().that().areAnnotatedWith(RestController.class)
                    .should().dependOnClassesThat().areAssignableTo(Repository.class);

    // La capa web es la puerta de entrada: nada de dentro puede depender de ella
    @ArchTest
    static final ArchRule nadieDependeDeWeb =
            noClasses().that().resideOutsideOfPackage("co.reparto.pedidos.web..")
                    .should().dependOnClassesThat().resideInAPackage("co.reparto.pedidos.web..");
}
