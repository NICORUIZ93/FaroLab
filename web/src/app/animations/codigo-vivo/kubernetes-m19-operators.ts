import { LiveCodeConfig } from './codigo-vivo-model';

export const KM19OP_CRD: LiveCodeConfig = {
  title: 'CRD: extender la API de Kubernetes con un recurso propio',
  steps: [
    {
      caption: 'Punto de partida: Kubernetes solo conoce Pod, Deployment, Service... Tu dominio (p. ej. "un Backup programado") no existe como recurso.',
      files: [{
        name: 'problema.txt',
        code: '# quieres declarar:   kind: Backup   cada 24h del volumen de datos\n# pero kubectl no conoce ese tipo:\n#   error: the server doesn\'t have a resource type "backup"',
      }],
      active: 'problema.txt',
      output: {
        cmd: 'kubectl get backups',
        lines: ["error: the server doesn't have a resource type \"backups\""],
      },
    },
    {
      caption: 'Solución: un CustomResourceDefinition (CRD) registra un tipo nuevo en la API. A partir de ahí kubectl trata Backup como cualquier recurso nativo.',
      files: [{
        name: 'backup-crd.yaml',
        code: 'apiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nmetadata:\n  name: backups.aurora.io\nspec:\n  group: aurora.io\n  scope: Namespaced\n  names: { kind: Backup, plural: backups }\n  versions:\n  - name: v1\n    served: true\n    storage: true\n    schema:\n      openAPIV3Schema:\n        type: object\n        properties:\n          spec:\n            type: object\n            properties:\n              cada: { type: string }   # "24h"\n              volumen: { type: string }',
      }],
      active: 'backup-crd.yaml',
      output: {
        cmd: 'kubectl apply -f backup-crd.yaml && kubectl get crd',
        lines: [
          'customresourcedefinition.apiextensions.k8s.io/backups.aurora.io created',
          'NAME                  CREATED AT',
          'backups.aurora.io     2026-01-10T10:30:00Z',
        ],
      },
    },
  ],
};

export const KM19OP_OPERATOR: LiveCodeConfig = {
  title: 'Operator: un controlador que reconcilia el estado deseado',
  steps: [
    {
      caption: 'Un CRD por sí solo no HACE nada: guardar un Backup en la API no crea ninguna copia. Falta quien actúe.',
      files: [{
        name: 'mi-backup.yaml',
        code: 'apiVersion: aurora.io/v1\nkind: Backup\nmetadata: { name: datos-diario }\nspec:\n  cada: "24h"\n  volumen: "pedidos-data"',
      }],
      active: 'mi-backup.yaml',
      output: {
        cmd: 'kubectl apply -f mi-backup.yaml',
        lines: [
          'backup.aurora.io/datos-diario created',
          '(existe el objeto, pero nadie hizo la copia todavía)',
        ],
      },
    },
    {
      caption: 'El Operator es un controlador en bucle: observa los Backup, compara estado deseado vs real y actúa para que coincidan (reconciliación). Es el patrón nativo de Kubernetes aplicado a tu dominio.',
      files: [{
        name: 'reconcile.go',
        code: 'func (r *BackupReconciler) Reconcile(ctx, req) (Result, error) {\n  var b aurorav1.Backup\n  r.Get(ctx, req.NamespacedName, &b)      // estado deseado\n  ultima := r.ultimaCopia(b)              // estado real\n  if venció(ultima, b.Spec.Cada) {\n    r.crearCronJobDeCopia(b)              // actuar\n    r.Status().Update(ctx, &b)            // registrar\n  }\n  return Result{RequeueAfter: time.Minute}, nil // volver a mirar\n}',
      }],
      active: 'reconcile.go',
      output: {
        cmd: 'kubectl get backup datos-diario -o jsonpath="{.status}"',
        lines: ['{"ultimaCopia":"2026-01-10T10:30:00Z","estado":"OK"}'],
      },
    },
  ],
};
