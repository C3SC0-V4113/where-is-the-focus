export interface CodeSnippet {
  css: string;
  tw: string;
}

export const snippets = {
  scroll: {
    css: `/* Reserva arriba y abajo lo que ocupa lo fijo */
html {
  scroll-padding-top: var(--header-h, 72px);
  scroll-padding-bottom: var(--banner-h, 0px);
}
/* Si el scroll es de un contenedor, va en él */
.panel { scroll-padding-block: 60px 56px; }`,
    tw: `<!-- En la raíz del documento -->
<html class="scroll-pt-18 scroll-pb-14">

<!-- O en el contenedor que hace scroll -->
<div class="h-80 overflow-auto scroll-pt-15 scroll-pb-14">
  …
</div>`,
  },
  hc: {
    css: `.btn:focus-visible {
  /* no se ve, pero Windows lo pinta */
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: 0 0 0 3px var(--focus-gap),
              0 0 0 6px var(--focus-color);
}
@media (forced-colors: active) {
  :focus-visible { outline: 3px solid Highlight; }
}`,
    tw: `<button class="focus-visible:outline-hidden
               focus-visible:outline-offset-2
               focus-visible:ring-3
               focus-visible:ring-blue-700
               focus-visible:ring-offset-3
               forced-colors:focus-visible:outline-3
               forced-colors:focus-visible:outline-[Highlight]">
  Guardar
</button>`,
  },
  fv: {
    css: `/* 1. Nada para el ratón */
:focus:not(:focus-visible) {
  outline: none;
}

/* 2. Indicador claro para el teclado */
:focus-visible {
  outline: 3px solid var(--focus-color);
  outline-offset: 3px;
}`,
    tw: `<!-- Antes: también aparece tras cada clic -->
<button class="focus:outline-3 focus:outline-red-700">
  Guardar cambios
</button>

<!-- Después: solo con teclado -->
<button class="focus-visible:outline-3
               focus-visible:outline-offset-3
               focus-visible:outline-blue-700">
  Guardar cambios
</button>`,
  },
  shadcn: {
    css: `/* globals.css: ajusta --ring y añade estados */
:root {
  --ring: oklch(0.47 0.25 266);          /* 6,5:1 sobre blanco */
  --success: oklch(0.43 0.11 155);
  --success-muted: oklch(0.95 0.04 155);
  --warning: oklch(0.48 0.11 65);
  --warning-muted: oklch(0.96 0.05 85);
  --destructive-muted: oklch(0.95 0.03 25);
}
.dark {
  --ring: oklch(0.78 0.11 272);
  --success: oklch(0.82 0.12 155);
  --success-muted: oklch(0.27 0.05 155);
  --warning: oklch(0.86 0.12 85);
  --warning-muted: oklch(0.29 0.05 75);
  --destructive-muted: oklch(0.27 0.06 25);
}
@theme inline {
  --color-success: var(--success);
  --color-success-muted: var(--success-muted);
  --color-warning: var(--warning);
  --color-warning-muted: var(--warning-muted);
  --color-destructive-muted: var(--destructive-muted);
}`,
    tw: `<!-- Foco de los componentes: anillo opaco y doble -->
<Button className="focus-visible:ring-ring
                   focus-visible:ring-3
                   focus-visible:ring-offset-2
                   focus-visible:ring-offset-background
                   focus-visible:outline-hidden">
  Guardar cambios
</Button>

<!-- Estados de cumplimiento con los tokens nuevos -->
<Badge className="bg-success-muted text-success">Cumple</Badge>
<Badge className="bg-warning-muted text-warning">Parcial</Badge>
<Badge className="bg-destructive-muted text-destructive">
  No cumple
</Badge>`,
  },
  campo: {
    css: `.field { position: relative; }
.field .bar {
  position: absolute; inset: auto 0 0;
  height: 3px; background: var(--focus-color);
  transform: scaleX(0); transition: transform .25s;
}
.field:focus-within .bar { transform: scaleX(1); transition: none; }
.field:focus-within label { color: var(--focus-color); }
/* para el modo de alto contraste */
.field input:focus { outline: 2px solid transparent; }`,
    tw: `<div class="group relative grid gap-1">
  <label class="text-sm text-stone-600 group-focus-within:text-blue-700">
    Correo electrónico
  </label>
  <input class="peer border-b-[1.5px] border-stone-500 bg-transparent py-2 focus:outline-hidden">
  <span class="absolute inset-x-0 bottom-0 h-[3px] scale-x-0 bg-blue-700 transition-transform peer-focus:scale-x-100 peer-focus:transition-none"></span>
</div>`,
  },
  invertir: {
    css: `.btn-outline {
  border: 2px solid currentColor;
  background: transparent;
}
.btn-outline:hover { background: rgb(0 0 0 / .08); }
.btn-outline:focus-visible {
  outline: 2px solid transparent;
  background: var(--text);
  color: var(--bg);
}`,
    tw: `<button class="rounded-full border-2 border-current px-5 py-3 hover:bg-black/5 focus-visible:bg-stone-900 focus-visible:text-white focus-visible:outline-hidden">
  Descargar informe
</button>`,
  },
  nav: {
    css: `nav a { position: relative; }
nav a::after {
  content: ""; position: absolute; inset: auto 0 0;
  height: 3px; background: var(--focus-color);
  transform: scaleX(0); transform-origin: left;
  transition: transform .2s;
}
nav a:hover::after { transform: scaleX(.35); }
nav a:focus-visible {
  color: var(--focus-color);
  outline: 2px solid transparent;
}
nav a:focus-visible::after { transform: scaleX(1); transition: none; }`,
    tw: `<a class="relative py-1.5 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-blue-700 after:transition-transform hover:after:scale-x-35 focus-visible:text-blue-700 focus-visible:outline-hidden focus-visible:after:scale-x-100 focus-visible:after:transition-none">
  Productos
</a>`,
  },
  subrayador: {
    css: `a {
  color: #171717;
  text-decoration-color: var(--focus-color);
}
a:focus-visible {
  outline: 2px solid var(--focus-color); /* without text-clipped backgrounds */
}
@supports (background: linear-gradient(#000 0 0) text) {
  a {
    color: transparent;
    background:
      linear-gradient(#fff 0 0) 0 0 / 0% 100% no-repeat text,
      linear-gradient(#171717 0 0) 0 0 / 100% 100% no-repeat text,
      linear-gradient(var(--focus-color) 0 0) 0 0 / 0% 100% no-repeat;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  a:focus-visible {
    outline-color: transparent;
    background-size: 100% 100%;
    transition: none; /* complete at once; only the exit sweeps */
  }
  @media (prefers-reduced-motion: no-preference) {
    a { transition: background-size .25s; }
  }
}
@media (forced-colors: active) {
  a { color: LinkText; background: none; }
}`,
    tw: `<a class="
  box-decoration-clone
  [--sweep:linear-gradient(#fff,#fff),linear-gradient(#171717,#171717),linear-gradient(var(--color-blue-700),var(--color-blue-700))]
  text-neutral-900 underline decoration-blue-700
  focus-visible:outline-2 focus-visible:outline-blue-700
  supports-[background:linear-gradient(#000_0_0)_text]:text-transparent
  supports-[background:linear-gradient(#000_0_0)_text]:bg-(image:--sweep)
  supports-[background:linear-gradient(#000_0_0)_text]:bg-size-[0%_100%,100%_100%,0%_100%]
  supports-[background:linear-gradient(#000_0_0)_text]:bg-no-repeat
  supports-[background:linear-gradient(#000_0_0)_text]:[background-clip:text,text,border-box]
  supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:bg-size-[100%_100%]
  supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:outline-transparent
  supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:transition-none
  supports-[background:linear-gradient(#000_0_0)_text]:motion-safe:transition-[background-size]
  supports-[background:linear-gradient(#000_0_0)_text]:motion-safe:duration-250
  forced-colors:bg-none forced-colors:text-[LinkText]
">
  términos de envío
</a>`,
  },
  visor: {
    css: `.card { position: relative; }
.card::before {
  content: ""; position: absolute; inset: -8px;
  --c: var(--focus-color);
  background:
    linear-gradient(var(--c) 0 0) top left / 18px 3px,
    linear-gradient(var(--c) 0 0) top left / 3px 18px,
    /* …repetir para las otras tres esquinas */;
  background-repeat: no-repeat;
  opacity: 0; transform: scale(1.08);
  transition: opacity .18s, transform .22s;
}
.card:focus-visible { outline: 2px solid transparent; }
.card:focus-visible::before { opacity: 1; transform: none; transition: none; }`,
    tw: `/* Con tantos fondos, conviene una utilidad propia.
   En tu CSS de entrada (Tailwind v4): */
@utility focus-visor {
  &::before { /* el mismo bloque que en CSS */ }
  &:focus-visible { outline: 2px solid transparent; }
  &:focus-visible::before { opacity: 1; transform: none; transition: none; }
}

<!-- y en el marcado -->
<a class="relative rounded-lg border p-4 focus-visor">
  Plan Equipo
</a>`,
  },
  capa: {
    css: `.thumb { position: relative; display: block; }
.thumb .veil {
  position: absolute; inset: 0;
  background: rgb(19 28 120 / .88);
  opacity: 0; transition: opacity .2s;
}
.thumb:is(:hover, :focus-visible) .veil { opacity: 1; }
.thumb:focus-visible { outline: 2px solid transparent; }
.thumb:focus-visible .veil {
  opacity: 1; transition: none; /* hover may fade; focus does not */
  box-shadow: inset 0 0 0 3px #fff;
}`,
    tw: `<a class="group relative block overflow-hidden rounded-lg focus-visible:outline-hidden">
  <img src="ruta.jpg" alt="">
  <span class="absolute inset-0 grid place-items-center bg-blue-950/90 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-focus-visible:transition-none group-focus-visible:inset-ring-3 group-focus-visible:inset-ring-white">
    Ver ruta →
  </span>
</a>`,
  },
  modal: {
    css: `<button id="abrir">Eliminar proyecto</button>
<dialog id="dlg" aria-labelledby="t">
  <h2 id="t">¿Eliminar el proyecto?</h2>
  <form method="dialog">
    <button autofocus>Cancelar</button>
    <button>Eliminar</button>
  </form>
</dialog>

<script>
  abrir.addEventListener('click', () => dlg.showModal());
  /* showModal() devuelve el foco al cerrar.
     Si tu modal no es <dialog>, hazlo tú: */
  dlg.addEventListener('close', () => abrir.focus());
</script>`,
    tw: `<AlertDialog>
  <AlertDialogTrigger
    render={
      <Button className="focus-visible:outline-3
                         focus-visible:outline-offset-3
                         focus-visible:outline-blue-700" />
    }
  >
    Eliminar proyecto
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogTitle>¿Eliminar el proyecto?</AlertDialogTitle>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancelar</AlertDialogCancel>
      <AlertDialogAction>Eliminar</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>`,
  },
  roving: {
    css: `const tabs = [...tablist.querySelectorAll('[role="tab"]')];
tablist.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement);
  const n = { ArrowRight: i + 1, ArrowLeft: i - 1,
              Home: 0, End: tabs.length - 1 }[e.key];
  if (n === undefined) return;
  e.preventDefault();
  const t = tabs[(n + tabs.length) % tabs.length];
  tabs.forEach(x => x.tabIndex = -1);
  t.tabIndex = 0;   // el único que entra con Tab
  t.focus();
  activar(t);       // aria-selected y su panel
});`,
    tw: `<!-- El JS es el mismo. El estilo, con variantes
     de atributo y focus-visible: -->
<button role="tab" aria-selected="true" tabindex="0"
  class="border-b-3 border-transparent px-4 py-2
         aria-selected:border-stone-900
         focus-visible:outline-hidden
         focus-visible:bg-blue-50
         focus-visible:inset-ring-2
         focus-visible:inset-ring-blue-700">
  Descripción
</button>`,
  },
} satisfies Record<string, CodeSnippet>;

const translations: ReadonlyArray<readonly [string, string]> = [
  [
    '/* Reserva arriba y abajo lo que ocupa lo fijo */',
    '/* Reserve the space taken by fixed content */',
  ],
  [
    '/* Si el scroll es de un contenedor, va en él */',
    '/* For a scroll container, set it there */',
  ],
  ['<!-- En la raíz del documento -->', '<!-- On the document root -->'],
  ['<!-- O en el contenedor que hace scroll -->', '<!-- Or on the scrolling container -->'],
  ['Nada para el ratón', 'Nothing for the mouse'],
  ['Indicador claro para el teclado', 'Clear indicator for the keyboard'],
  ['Antes: también aparece tras cada clic', 'Before: also shows after every click'],
  ['Después: solo con teclado', 'After: keyboard only'],
  ['Guardar cambios', 'Save changes'],
  ['globals.css: ajusta --ring y añade estados', 'globals.css: adjust --ring and add states'],
  ['6,5:1 sobre blanco', '6.5:1 on white'],
  ['Foco de los componentes: anillo opaco y doble', 'Component focus: opaque double ring'],
  ['Estados de cumplimiento con los tokens nuevos', 'Compliance states with the new tokens'],
  ['Cumple', 'Pass'],
  ['Parcial', 'Partial'],
  ['No cumple', 'Fail'],
  ['para el modo de alto contraste', 'for high contrast mode'],
  ['alto contraste', 'high contrast'],
  ['Correo electrónico', 'Email'],
  ['Descargar informe', 'Download report'],
  ['Productos', 'Products'],
  ['términos de envío', 'shipping terms'],
  ['repetir para las otras tres esquinas', 'repeat for the other three corners'],
  [
    'Con tantos fondos, conviene una utilidad propia.',
    'With several backgrounds, define a utility.',
  ],
  ['En tu CSS de entrada (Tailwind v4):', 'In your Tailwind v4 stylesheet:'],
  ['el mismo bloque que en CSS', 'same block as the CSS'],
  ['y en el marcado', 'and in the markup'],
  ['Plan Equipo', 'Team plan'],
  ['ruta.jpg', 'path/to/image.jpg'],
  ['Ver ruta →', 'View route →'],
  ['¿Eliminar el proyecto?', 'Delete the project?'],
  ['Eliminar proyecto', 'Delete project'],
  ['Cancelar', 'Cancel'],
  ['>Eliminar<', '>Delete<'],
  ['no se ve, pero Windows lo pinta', 'invisible, but Windows paints it'],
  ['Guardar', 'Save'],
  ['showModal() devuelve el foco al cerrar.', 'showModal() returns focus on close.'],
  ['Si tu modal no es <dialog>, hazlo tú:', 'If your modal isn’t a <dialog>, do it yourself:'],
  ['el único que entra con Tab', 'the only one reached with Tab'],
  ['aria-selected y su panel', 'aria-selected and its panel'],
  ['El JS es el mismo. El estilo, con variantes', 'The JS is the same. Styling, with attribute'],
  ['     de atributo y focus-visible:', '     and focus-visible variants:'],
  ['Descripción', 'Description'],
];

export function getSnippetCode(snippet: CodeSnippet, language: 'css' | 'tw', locale: 'es' | 'en') {
  const code = snippet[language];
  return locale === 'en'
    ? translations.reduce(
        (translated, [spanish, english]) => translated.split(spanish).join(english),
        code
      )
    : code;
}
