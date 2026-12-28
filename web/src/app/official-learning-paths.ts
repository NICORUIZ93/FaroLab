export interface OfficialLearningPath {
  trackId: string;
  source: string;
  sourceUrl: string;
}

/**
 * Fuente oficial única de cada curso activo y de los módulos específicos de Cloud.
 */
export const OFFICIAL_LEARNING_PATHS: OfficialLearningPath[] = [
  { trackId: 'linux', source: 'The Linux Command Line y documentación de Ubuntu', sourceUrl: 'https://ubuntu.com/tutorials/command-line-for-beginners' },
  { trackId: 'sql', source: 'Documentación de PostgreSQL', sourceUrl: 'https://www.postgresql.org/docs/current/tutorial.html' },
  { trackId: 'java', source: 'Dev.java Learn', sourceUrl: 'https://dev.java/learn/' },
  { trackId: 'spring-boot', source: 'Spring Guides', sourceUrl: 'https://spring.io/guides' },
  { trackId: 'angular', source: 'Tutoriales de Angular', sourceUrl: 'https://angular.dev/tutorials' },
  { trackId: 'ios', source: 'Tutoriales de Apple', sourceUrl: 'https://developer.apple.com/tutorials/app-dev-training' },
  { trackId: 'flutter', source: 'Aprende Flutter', sourceUrl: 'https://docs.flutter.dev/learn' },
  { trackId: 'clean-code', source: 'Spring Framework y Arquitectura Limpia', sourceUrl: 'https://docs.spring.io/spring-framework/reference/' },
  { trackId: 'spring-microservices', source: 'Spring Cloud', sourceUrl: 'https://spring.io/projects/spring-cloud' },
  { trackId: 'pruebas-carga', source: 'Grafana k6', sourceUrl: 'https://grafana.com/docs/k6/latest/' },
  { trackId: 'farologistica-360', source: 'Spring Boot, Keycloak, Flutter y Floci', sourceUrl: 'https://docs.spring.io/spring-boot/index.html' },
  { trackId: 'docker', source: 'Documentación de Docker', sourceUrl: 'https://docs.docker.com/get-started/' },
  { trackId: 'kubernetes', source: 'Tutoriales de Kubernetes', sourceUrl: 'https://kubernetes.io/docs/tutorials/' },
  { trackId: 'cloud', sourceUrl: 'https://docs.aws.amazon.com/', source: 'Documentación oficial de AWS' },
  { trackId: 'ciberseguridad', source: 'MITRE ATT&CK y NIST CSF 2.0', sourceUrl: 'https://attack.mitre.org/' },
  { trackId: 'matematicas-base', source: 'OpenStax Precalculus 2e', sourceUrl: 'https://openstax.org/details/books/precalculus-2e' },
  { trackId: 'algebra-lineal', source: 'Lay, Álgebra lineal y MIT OCW 18.06', sourceUrl: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/' },
  { trackId: 'calculo', source: 'OpenStax Calculus Volume 1', sourceUrl: 'https://openstax.org/details/books/calculus-volume-1' },
  { trackId: 'ecuaciones-diferenciales', source: 'MIT OCW 18.03 — Differential Equations', sourceUrl: 'https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/' },
  { trackId: 'senales-sistemas', source: 'MIT OCW — Signals & Systems', sourceUrl: 'https://ocw.mit.edu/resources/res-6-007-signals-and-systems-spring-2011/' },
  { trackId: 'control-1', source: 'Control Tutorials (Universidad de Michigan)', sourceUrl: 'https://ctms.engin.umich.edu/CTMS/index.php?aux=Home' },
  { trackId: 'fisica-em', source: 'OpenStax University Physics Vol. 2', sourceUrl: 'https://openstax.org/details/books/university-physics-volume-2' },
  { trackId: 'circuitos-i', source: 'MIT OCW — Circuits & Electronics', sourceUrl: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/' },
  { trackId: 'circuitos-ii', source: 'MIT OCW — Circuits & Electronics', sourceUrl: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/' },
  { trackId: 'electronica-i', source: 'MIT OCW — Circuits & Electronics', sourceUrl: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/' },
  { trackId: 'control-2', source: 'Control Tutorials (Digital Control)', sourceUrl: 'https://ctms.engin.umich.edu/CTMS/index.php?aux=Index_Digital' },
  { trackId: 'electronica-potencia', source: 'MIT OCW — Power Electronics', sourceUrl: 'https://ocw.mit.edu/courses/6-334-power-electronics-spring-2007/' },
  { trackId: 'mongodb', source: 'Documentación de MongoDB', sourceUrl: 'https://www.mongodb.com/docs/manual/' },
  { trackId: 'react', source: 'Documentación oficial de React', sourceUrl: 'https://react.dev/learn' },
  { trackId: 'stack-aurora', source: 'Documentación de Node.js, React y Flutter', sourceUrl: 'https://nodejs.org/docs/latest-v22.x/api/' },
];

const CLOUD_MODULE_SOURCES: Record<number, { label: string; url: string }> = {
  2: { label: 'Amazon S3', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html' },
  3: { label: 'Amazon SQS', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html' },
  4: { label: 'Amazon DynamoDB', url: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html' },
  5: { label: 'AWS Lambda', url: 'https://docs.aws.amazon.com/lambda/latest/dg/welcome.html' },
  6: { label: 'Amazon API Gateway', url: 'https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html' },
  7: { label: 'AWS IAM', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html' },
  10: { label: 'AWS Secrets Manager', url: 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html' },
  11: { label: 'Amazon EventBridge', url: 'https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html' },
  12: { label: 'Amazon CloudWatch', url: 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html' },
  13: { label: 'Amazon RDS', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html' },
  14: { label: 'Amazon ECS', url: 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html' },
  15: { label: 'AWS CloudFormation', url: 'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html' },
  16: { label: 'AWS Step Functions', url: 'https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html' },
  17: { label: 'Amazon Kinesis', url: 'https://docs.aws.amazon.com/streams/latest/dev/introduction.html' },
  18: { label: 'Amazon Cognito', url: 'https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html' },
  19: { label: 'Amazon Athena', url: 'https://docs.aws.amazon.com/athena/latest/ug/what-is.html' },
  20: { label: 'Amazon Bedrock', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html' },
  21: { label: 'Amazon EC2', url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html' },
  22: { label: 'Elastic Load Balancing', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html' },
  23: { label: 'Amazon ElastiCache', url: 'https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/WhatIs.html' },
  24: { label: 'AWS CodeBuild', url: 'https://docs.aws.amazon.com/codebuild/latest/userguide/welcome.html' },
  25: { label: 'AWS Config', url: 'https://docs.aws.amazon.com/config/latest/developerguide/WhatIsConfig.html' },
  26: { label: 'Amazon Data Firehose', url: 'https://docs.aws.amazon.com/firehose/latest/dev/what-is-this-service.html' },
  27: { label: 'AWS AppSync', url: 'https://docs.aws.amazon.com/appsync/latest/devguide/what-is-appsync.html' },
  28: { label: 'Amazon Neptune', url: 'https://docs.aws.amazon.com/neptune/latest/userguide/intro.html' },
  29: { label: 'AWS Cost Explorer', url: 'https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html' },
  30: { label: 'AWS Transfer Family', url: 'https://docs.aws.amazon.com/transfer/latest/userguide/what-is-aws-transfer-family.html' },
  34: { label: 'Floci AWS oficial', url: 'https://floci.io/aws/' },
};

export const findOfficialLearningPath = (trackId: string): OfficialLearningPath | undefined =>
  OFFICIAL_LEARNING_PATHS.find(path => path.trackId === trackId);

export function officialSourceFor(trackId: string, moduleId?: number): { label: string; url: string } | undefined {
  if (trackId === 'control-1' && moduleId === 29) {
    return { label: 'MIT: circuitos y electrónica', url: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/' };
  }
  if (trackId === 'cloud' && moduleId !== undefined && CLOUD_MODULE_SOURCES[moduleId]) {
    return CLOUD_MODULE_SOURCES[moduleId];
  }
  const entry = findOfficialLearningPath(trackId);
  return entry ? { label: entry.source, url: entry.sourceUrl } : undefined;
}
