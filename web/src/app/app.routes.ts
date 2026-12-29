import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'FaroLab · Academia técnica en español',
    loadComponent: () => import('./catalog/course-catalog').then(m => m.CourseCatalogComponent),
  },
  {
    // Ruta canónica del catálogo es '/'. '/catalogo' se conserva como alias.
    path: 'catalogo',
    redirectTo: '',
    pathMatch: 'full',
  },
  // Rutas históricas del laboratorio: se conservan aunque el resto de URLs desconocidas den 404.
  {
    path: 'laboratorio/cloud-local',
    redirectTo: '',
    pathMatch: 'full',
  },
  {
    path: 'laboratorio/floci',
    redirectTo: '',
    pathMatch: 'full',
  },
  {
    path: 'temario',
    title: 'Temario completo · FaroLab',
    loadComponent: () => import('./catalog/curriculum-library').then(m => m.CurriculumLibraryComponent),
  },
  {
    path: 'simuladores',
    title: 'Laboratorios interactivos · FaroLab',
    loadComponent: () => import('./catalog/simulators-page').then(m => m.SimulatorsPageComponent),
  },
  {
    path: 'repaso',
    title: 'Repaso espaciado · FaroLab',
    loadComponent: () => import('./catalog/review-page').then(m => m.ReviewPageComponent),
  },
  {
    path: 'verificar',
    title: 'Verificar certificado · FaroLab',
    loadComponent: () => import('./catalog/verify-page').then(m => m.VerifyPageComponent),
  },
  {
    path: 'temario/:stackId',
    loadComponent: () => import('./catalog/curriculum-library').then(m => m.CurriculumStackComponent),
  },
  {
    path: 'curso/microservicios',
    redirectTo: 'curso/spring-microservices/overview',
    pathMatch: 'full',
  },
  {
    path: 'curso/microservicios/:moduleId',
    redirectTo: 'curso/spring-microservices/overview',
    pathMatch: 'full',
  },
  {
    path: 'curso/:trackId/certificado',
    title: 'Certificado · FaroLab',
    loadComponent: () => import('./course/certificate').then(m => m.CertificateComponent),
  },
  {
    path: 'curso/:trackId',
    loadComponent: () => import('./course/course-shell').then(m => m.CourseShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      { path: 'overview', loadComponent: () => import('./course/track-overview').then(m => m.TrackOverviewComponent) },
      { path: ':moduleId/tema/:topicIndex', loadComponent: () => import('./course/lesson-viewer').then(m => m.LessonViewerComponent) },
      { path: ':moduleId', loadComponent: () => import('./course/lesson-viewer').then(m => m.LessonViewerComponent) },
    ],
  },
  {
    path: 'animaciones/:name',
    loadComponent: () => import('./animations/animation-page').then(m => m.AnimationPageComponent),
  },
  {
    path: '**',
    loadComponent: () => import('./not-found').then(m => m.NotFoundComponent),
  },
];
