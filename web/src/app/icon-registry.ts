import {
  Activity, Apple, Atom, BookOpen, Braces, Container, Database, FileCode, Gauge, MessagesSquare, ShieldCheck, Ship, Terminal, Workflow, ChevronDown, ChevronRight, Circle, CircleCheck, CloudCog, Coffee,
  Command, GitBranch, Layers, Leaf, LucideIconData, Network, Search, Server, Shield, Smartphone, Truck, Wind, X,
  Calculator, Grid3x3, Sigma, Spline, Waves, SlidersHorizontal, Magnet, CircuitBoard, Zap, Cpu, Power, FileJson, Sparkles, Boxes, Lock,
} from 'lucide-angular';

/** Mapea el campo string `Track.icon` a su icono lucide-angular, para mantener
 *  los archivos de datos (tracks/*.track.ts) libres de imports de UI. */
export const TRACK_ICONS: Record<string, LucideIconData> = {
  'book-open': BookOpen,
  'cloud-cog': CloudCog,
  'git-branch': GitBranch,
  'braces': Braces,
  'server': Server,
  'shield': Shield,
  'atom': Atom,
  'coffee': Coffee,
  'leaf': Leaf,
  'network': Network,
  'layers': Layers,
  'smartphone': Smartphone,
  'apple': Apple,
  'wind': Wind,
  'truck': Truck,
  'activity': Activity,
  'terminal': Terminal,
  'database': Database,
  'shield-check': ShieldCheck,
  'container': Container,
  'ship': Ship,
  'workflow': Workflow,
  'file-code': FileCode,
  'gauge': Gauge,
  'messages': MessagesSquare,
  'calculator': Calculator,
  'grid': Grid3x3,
  'sigma': Sigma,
  'spline': Spline,
  'waves': Waves,
  'sliders': SlidersHorizontal,
  'magnet': Magnet,
  'circuit-board': CircuitBoard,
  'zap': Zap,
  'cpu': Cpu,
  'power': Power,
  'file-json': FileJson,
  'sparkles': Sparkles,
  'boxes': Boxes,
  'lock': Lock,
};

export const SHARED_ICONS = {
  ChevronDown, ChevronRight, Circle, CircleCheck, Command, Search, X,
};

