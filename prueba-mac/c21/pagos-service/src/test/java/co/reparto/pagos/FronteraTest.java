package co.reparto.pagos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "co.reparto.pagos", importOptions = ImportOption.DoNotIncludeTests.class)
class FronteraTest {

    @ArchTest
    static final ArchRule soloElAclHablaConElExterior = noClasses()
            .that().resideOutsideOfPackage("co.reparto.pagos.pasarela..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("org.springframework.web.client..", "tools.jackson..");
}
