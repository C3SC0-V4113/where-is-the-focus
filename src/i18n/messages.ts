import { protectCriteria } from '../lib/protect-criteria';

export type Locale = 'es' | 'en';

export const es = protectCriteria({
  title: 'Dónde está el foco',
  description:
    'Quien navega con teclado no tiene puntero. Lo que le dice dónde está es el indicador de foco, así que merece el mismo cuidado que cualquier otro estado de un componente.',
  heroEyebrow: 'Foco visible · WCAG 2.2 · CSS y Tailwind',
  heroTabHint: 'Esta página se recorre con [[Tab]]. Pruébalo.',
  heroMeta: '8 argumentos · 6 laboratorios · ejemplos en CSS y Tailwind v4',
  heroTitleBefore: 'El ',
  heroTitleRinged: 'foco',
  heroTitleAfter: ' también es diseño',
  tocLabel: 'Contenido',
  tocEntry01: 'El planteamiento',
  tocEntry02: 'Qué piden las reglas',
  tocEntry03: 'Teclado sí, clic no',
  tocEntry04: 'Diseñar el indicador',
  tocEntry05: 'Más allá del anillo',
  tocEntry06: 'Que nada lo tape',
  tocEntry07: 'A dónde va el foco',
  tocEntry08: 'Preguntas frecuentes',
  tocEntry09: 'Llévatelo a tu proyecto',
  heroSkillsLink: 'Instala las skills en tu proyecto',
  ogImageAlt: 'Cuadrado azul de la marca y el título «Dónde está el foco».',
  skipLink: 'Saltar al contenido',
  languageLabel: 'Idioma',
  themeLabel: 'Tema',
  themeLight: 'Claro',
  themeDark: 'Oscuro',
  notFound: {
    title: 'Página no encontrada',
    description: 'La página que buscas no existe. Vuelve al inicio para seguir leyendo.',
    home: 'Ir al inicio',
  },
  codeExample: {
    copy: 'Copiar',
    copied: 'Copiado',
    selectAndCopy: 'Selecciona y copia',
    language: 'Lenguaje del ejemplo',
  },
  footerName: 'Francisco Valle',
  footerRole: 'Desarrollo web front-end',
  footer: {
    social: ['cescovalle.com', 'GitHub'],
    referencesTitle: 'Referencias',
    references: [
      'WCAG 2.4.7 Foco visible',
      'WCAG 2.4.11 Foco no oculto',
      'WCAG 1.4.11 Contraste no textual',
      'WCAG 2.4.13 Apariencia del foco',
      'WCAG 2.4.3 Orden del foco',
      'WCAG 2.4.1 Evitar bloques',
      'Sara Soueidan: indicadores de foco',
      'Vercel: Web Interface Guidelines',
      'W3C: patrones ARIA',
      'Tailwind: estados',
      'shadcn/ui: temas',
      'MDN: :focus-visible',
    ],
    closingLine: 'Ejemplos en CSS y en Tailwind CSS v4.',
  },
  sections: {
    premise: {
      number: '01 · El planteamiento',
      title: 'El problema no es el foco.',
      soft: 'Es el anillo que nadie diseñó.',
      intro:
        'Casi todas las quejas sobre el foco tienen el mismo origen: el contorno por defecto del navegador aparece después de cada clic y no combina con nada. La reacción habitual es quitarlo con una línea de CSS. Eso resuelve la queja visual, pero deja sin orientación a quien usa teclado, lector de pantalla u otra tecnología de apoyo.',
      lead: 'Hay una salida mejor, y casi siempre cuesta menos que la discusión: mostrar el foco solo cuando hace falta y diseñarlo como un estado más.',
      failTitle: 'Lo que suele salir mal',
      failures:
        'Se elimina el contorno con `outline: none` y no se pone nada en su lugar.|El indicador es solo un cambio de color suave, por debajo del contraste 3:1.|Una cabecera fija o un banner tapa el elemento enfocado.|Al cerrar un modal o eliminar un elemento, el foco se pierde en el inicio de la página.',
      goodTitle: 'Lo que funciona',
      good: '`:focus-visible` muestra el indicador con teclado y no después de un clic.|Un doble anillo, claro y oscuro, mantiene el contraste sobre cualquier fondo.|`scroll-padding` reserva el espacio de lo que está fijo.|El foco se mueve a propósito: al título nuevo, al siguiente elemento o al botón de origen.',
    },
    rules: {
      number: '02 · Qué piden las reglas',
      title: 'Visible, sin tapar y con contraste',
      intro:
        'WCAG no obliga a usar un recuadro azul. Pide tres cosas: que el foco se vea, que nada lo cubra y que se distinga de lo que lo rodea. La forma es una decisión de diseño.',
      criterionTitles: 'Foco visible|Foco no oculto|Contraste no textual|Apariencia del foco',
      criterionText:
        'Todo lo que se opera con teclado tiene un indicador visible. Quitar el contorno sin sustituto es un fallo directo.|Nuevo en 2.2. El elemento enfocado no puede quedar tapado por completo por cabeceras fijas, banners o chats.|El indicador necesita 3:1 frente a los colores que tiene al lado.|Opcional, pero es buena referencia: un área al menos igual a la de un perímetro de 2 px de grosor y 3:1 entre el estado con foco y sin foco.',
      legend: 'Cómo leer los resultados de los laboratorios',
      level: 'Nivel',
      stateLabels: 'Cumple|Parcial|No cumple',
      stateText:
        'cumple el criterio|cumple AA pero no AAA, o solo en parte de la superficie|falla un criterio AA',
      more: 'Las páginas «Understanding» del W3C explican cada criterio con ejemplos y técnicas. Están enlazadas en el título de cada tarjeta.',
    },
    focusVisible: {
      number: '03 · Teclado sí, clic no',
      title: 'Mostrarlo solo cuando hace falta',
      paragraphs: [
        '`:focus` se activa cada vez que un elemento recibe el foco, también con un clic. `:focus-visible` se activa solo cuando el navegador entiende que la persona necesita verlo: al usar el teclado, o cuando un script mueve el foco después de usar el teclado. Funciona en todos los navegadores actuales desde 2022.',
        'Este cambio de selector resuelve la mayoría de las quejas: quien usa el ratón deja de ver anillos tras cada clic, y quien usa teclado los sigue teniendo.',
      ],
      more: {
        label: 'Más: ',
        separator: ' · ',
        links: [
          {
            text: ':focus-visible en MDN',
          },
          {
            text: 'Vercel, «Clear focus» en las Web Interface Guidelines',
          },
        ],
      },
      lab1: {
        title: 'Laboratorio 1',
        task: 'Haz clic en los dos botones. Después recórrelos con [[Tab]].',
        tags: [':focus', ':focus-visible'],
        save: 'Guardar cambios',
        initial: 'Todavía no has interactuado con los botones.',
        outcomes: ['Como se espera', 'Molesta'],
        buttonWith: ['Botón', 'con'],
        inputMethods: ['el ratón', 'el teclado'],
        ringOutcomes: ['el anillo se ve', 'el anillo no se ve'],
      },
    },
    ring: {
      number: '04 · Diseñar el indicador',
      title: 'Un anillo pensado para el fondo donde vive',
      paragraphs: [
        'Un anillo de un solo color funciona sobre un fondo y desaparece sobre otro. Sobre el color de marca su contraste puede bajar a 1:1. El doble anillo lleva un aro claro y uno oscuro, así que siempre hay uno que contrasta.',
        'El estilo discontinuo o punteado también es válido sobre colores planos. Sobre una foto, sus huecos dejan pasar la imagen y el contorno se fragmenta. Prueba las combinaciones y copia el resultado.',
      ],
      more: {
        label: 'Más: ',
        links: [
          {
            text: 'Sara Soueidan, «A guide to designing accessible, WCAG-conformant focus indicators»',
          },
        ],
        after: ', con el indicador blanco y negro probado sobre varios fondos.',
      },
      pull: 'Si usas shadcn/ui, revisa el token `--ring`.',
      pullParagraph:
        'Los componentes de shadcn dibujan el foco con `--ring`, y en el tema neutral es un gris claro (`oklch(0.708 0 0)`) que sobre blanco da unos 2,6:1. Queda por debajo del 3:1 que pide 1.4.11. Además, varios componentes lo aplican con transparencia (`ring-ring/50`), lo que baja aún más el contraste. Basta con cambiar el token y añadir los estados que usa esta página.',
      pullMore: {
        label: 'Más: ',
        links: [{ text: 'tokens y temas en shadcn/ui' }],
      },
      lab2: {
        title: 'Laboratorio 2',
        task: 'Ajusta el indicador y mira si cumple en cada fondo.',
        save: 'Guardar cambios',
        preview: 'vista previa con foco activo',
        style: 'Estilo',
        styles: ['Sólido', 'Discontinuo', 'Punteado', 'Doble anillo'],
        color: 'Color',
        colors: ['Azul', 'Tinta', 'Blanco', 'Pastel'],
        background: 'Fondo',
        backgrounds: ['Claro', 'Oscuro', 'Marca', 'Foto'],
        width: 'Grosor',
        offset: 'Separación',
        state: ['Cumple', 'Parcial', 'No cumple'],
        contrast: 'Contraste',
        between: 'entre',
        and: 'y',
        contrastOk: '1.4.11 pide 3:1 frente al fondo',
        contrastWarn: 'llega a 3:1 en unas zonas de la imagen y en otras no',
        contrastBad: 'por debajo del 3:1 que pide 1.4.11',
        widthOk: '2.4.13 pide al menos 2 px de perímetro',
        widthWarn: 'cumple 2.4.7, pero no la referencia de 2 px de 2.4.13 (AAA)',
        dashed: 'Discontinuo',
        dotted: 'Punteado',
        photoStyle: 'los huecos dejan ver la imagen y el contorno se fragmenta',
        flatStyle: 'sobre un color plano se lee bien',
        note: 'En Tailwind v4, `outline-hidden` deja un contorno transparente que sigue apareciendo en el modo de alto contraste; `outline-none` lo quita por completo.',
      },
    },
    beyondRing: {
      number: '05 · Más allá del anillo',
      title: 'Cualquier cambio claro sirve',
      paragraphs: [
        'WCAG pide que se vea dónde está el foco, no que haya un anillo. Una línea, un relleno o un marco valen si cumplen cuatro condiciones: 3:1 de contraste entre estados, algo más que un cambio de tono, un aspecto distinto del hover y nada que lo recorte.',
        'Recorre las seis piezas con [[Tab]] y compáralas con el ratón. Todas dejan un contorno transparente debajo para el modo de alto contraste.',
      ],
      more: {
        label: 'Más: ',
        links: [{ text: 'cómo medir el área y el contraste en 2.4.13' }],
      },
      gallery: {
        code: { trigger: 'Ver código' },
        field: {
          label: 'Correo electrónico',
          placeholder: 'nombre@empresa.com',
          title: 'Línea que crece bajo el campo',
          description:
            'La línea inferior es el único indicador visual del foco: pasa de 1,5 px gris a 3 px de color. En campos de texto también aparece con el clic, porque indica dónde se escribe. Para 2.4.13 tendría que llegar a unos 5 px.',
        },
        button: {
          label: 'Descargar informe',
          title: 'Botón que se invierte',
          description:
            'El botón de contorno se rellena con el color del texto. El cambio ocupa toda la superficie y supera el criterio AAA sin añadir nada alrededor.',
        },
        nav: {
          label: 'Ejemplo de navegación',
          links: ['Inicio', 'Productos', 'Precios', 'Ayuda'],
          title: 'Subrayado parcial y completo',
          description:
            'Con el ratón aparece un trazo corto. Con teclado el subrayado cubre la palabra entera y el texto cambia de color, así hover y foco nunca se confunden.',
        },
        highlight: {
          lead: 'Consulta los ',
          first: 'términos de envío',
          between: ' o escribe a ',
          second: 'soporte',
          end: ' si tu pedido no llega.',
          title: 'Subrayador en enlaces de texto',
          description:
            'Un fondo de color cubre el enlace al instante y el texto pasa a blanco para conservar el contraste. Se lee como un rotulador.',
        },
        viewfinder: {
          plan: 'Plan Equipo',
          details: 'Hasta 25 personas · anual',
          title: 'Esquinas de visor',
          description:
            'Cuatro escuadras, como el enfoque de una cámara, se cierran sobre la tarjeta. Marcan la posición con menos peso que un marco completo.',
        },
        overlay: {
          ariaLabel: 'Ver ruta: Valle Nevado',
          action: 'Ver ruta →',
          title: 'Capa sobre la imagen',
          description:
            'La imagen se cubre con un velo de color y la acción escrita. Con teclado suma un borde interior blanco para distinguirse del hover.',
        },
      },
    },
    obscured: {
      number: '06 · Que nada lo tape',
      title: 'Visible también significa a la vista',
      paragraphs: [
        'Al pulsar [[Tab]], el navegador solo desplaza la página si el siguiente elemento está fuera de la vista. Una cabecera fija o un banner de cookies están dentro de ella, así que el elemento puede quedar debajo sin que el navegador lo note. `scroll-padding` le dice cuánto espacio está ocupado.',
        'El segundo caso es el modo de alto contraste de Windows: elimina las sombras y los fondos, y un foco hecho solo con `box-shadow` desaparece. Un contorno transparente lo salva, porque el sistema lo pinta con su propio color.',
      ],
      more: {
        label: 'Más: ',
        separator: ' · ',
        links: [
          { text: '2.4.11 Foco no oculto (mínimo)' },
          { text: '2.4.12 (mejorado)' },
          { text: 'forced-colors en MDN' },
        ],
      },
      lab3: {
        title: 'Laboratorio 3',
        task: 'Entra en la tienda con [[Tab]] y avanza. Vuelve con [[Shift]] + [[Tab]].',
        toggle: 'Aplicar scroll-padding',
        shop: 'Tienda',
        cart: 'Carrito (2)',
        cookie: 'Usamos cookies para recordar tu carrito.',
        accept: 'Aceptar',
        initial: 'Aún no hay ningún producto con foco.',
        status: {
          completeLabel: 'Cumple',
          complete: 'se ve completo.',
          partialLabel: 'Parcial',
          partial: 'queda tapado en parte: cumple 2.4.11 (AA), pero no 2.4.12 (AAA).',
          coveredLabel: 'No cumple',
          covered: 'queda tapado por completo. Falla 2.4.11.',
        },
      },
      lab4: {
        title: 'Laboratorio 4',
        task: 'Recorre los tres botones. Activa la simulación y repite.',
        toggle: 'Simular alto contraste',
        buttons: ['Solo sombra', 'Contorno transparente + sombra', 'Solo cambio de fondo'],
        pass: 'Cumple',
        fail: 'No cumple',
        initial: 'Aún no hay ningún botón con foco.',
        normal: ': fuera del modo de alto contraste se ve bien.',
        transparentOutline: ': el sistema pinta el contorno transparente.',
        indicatorMissing: ': sin sombras ni fondos, el foco desaparece.',
        note: 'Es una aproximación. Para probarlo de verdad: DevTools de Chrome o Edge, panel Rendering, opción «Emulate CSS media feature forced-colors».',
      },
    },
    movement: {
      number: '07 · A dónde va el foco',
      title: 'Cuando cambia la pantalla, decide tú a dónde va el foco',
      paragraphs: [
        'Al abrir un modal, cambiar de vista o eliminar un elemento, lo que tenía el foco puede desaparecer. Si nadie decide a dónde va, el navegador lo deja al inicio de la página. Mover el foco es obligatorio (2.4.3); que se vea o no lo decide `:focus-visible`.',
        'En pestañas, menús y barras de herramientas, [[Tab]] entra y sale del componente, y las flechas recorren las opciones. Solo una opción tiene `tabindex="0"` a la vez; las demás tienen `-1`.',
      ],
      pull: 'Al cerrar un modal, el foco vuelve al botón que lo abrió. Con el ratón no se ve el anillo; con [[Esc]], sí.',
      lab5: {
        title: 'Laboratorio 5',
        task: 'Abre el diálogo y ciérralo con el ratón. Repite con [[Enter]] y [[Esc]].',
        triggerFocus: 'Eliminar proyecto (:focus)',
        triggerFocusVisible: 'Eliminar proyecto (:focus-visible)',
        initial: 'Aún no has abierto el diálogo.',
        opened: 'Diálogo abierto. El foco está en «Cancelar».',
        closedWith: 'Cerrado con',
        mouse: 'el ratón',
        keyboard: 'el teclado',
        focusReturned: 'El foco volvió al botón',
        andRing: 'y el anillo',
        visible: 'se ve',
        hidden: 'no se ve',
        dialogTitle: '¿Eliminar el proyecto «Rediseño web»?',
        dialogDescription:
          'Se eliminarán 24 archivos. El foco empieza en «Cancelar» para que un Enter repetido no elimine nada.',
        cancel: 'Cancelar',
        confirm: 'Eliminar',
      },
      lab6: {
        title: 'Laboratorio 6',
        task: 'Llega a las pestañas con [[Tab]], muévete con [[←]] [[→]] y mira cómo cambia el tabindex.',
        arrowInstructions: 'Usa las flechas izquierda y derecha.',
        tablist: 'Detalles del producto',
        tabs: ['Descripción', 'Medidas', 'Envío', 'Opiniones'],
        panels: [
          'Mochila de 22 litros en tejido reciclado, con espalda ventilada.',
          '48 × 30 × 18 cm · 680 g.',
          'Gratis desde 40 €. Llega en 48 horas.',
          '4,7 de 5 en 312 opiniones.',
        ],
      },
      more: {
        label: 'Más: ',
        separator: ' · ',
        links: [
          { text: '2.4.3 Orden del foco' },
          { text: 'W3C, navegación por teclado en componentes' },
          { text: 'patrón de pestañas' },
        ],
      },
    },
    objections: {
      number: '08 · Preguntas frecuentes',
      title: 'Lo que suele preguntarse en el equipo',
      items: [
        {
          question: '«El anillo se ve feo»',
          answer:
            'El anillo por defecto del navegador no está pensado para ninguna marca. Uno diseñado con los colores, el radio y la separación del sistema de diseño se integra igual que el hover. Si aun así no convence, las piezas de la sección 05 ofrecen alternativas sin anillo.',
          answerLink: '',
        },
        {
          question: '«Al cerrar el modal, el botón se queda marcado»',
          answer:
            'El foco tiene que volver al botón; si no, quien usa teclado acaba al principio de la página. Con `:focus-visible` ese regreso no se ve tras un clic y sí tras [[Esc]]. Lo puedes comprobar en el laboratorio 5.',
          answerLink: '',
        },
        {
          question: '«Casi nadie navega con teclado»',
          answer:
            'El teclado lo usan personas con movilidad reducida, usuarios de lectores de pantalla, de conmutadores y de control por voz, y también muchas personas que rellenan formularios rápido. Además, 2.4.7 es nivel AA, el que suelen exigir las leyes de accesibilidad.',
          answerLink: '2.4.7',
        },
        {
          question: '«¿No basta con cambiar el color del botón?»',
          answer:
            'Solo si el cambio llega a 3:1 frente al estado anterior y no depende únicamente del tono. Un 10 % de tinte o una sombra suave no llegan. Súmale una forma: línea, grosor, marco o icono.',
          answerLink: '',
        },
        {
          question: '«Usamos una librería de componentes»',
          answer:
            'Revisa qué selector usa. Muchas aplican el foco con `:focus` o con una clase propia, como `.Mui-focusVisible`. Ajusta sus tokens de tema en lugar de pisarlos con CSS global. En Tailwind, cambia `focus:` por `focus-visible:`.',
          answerLink: '',
        },
        {
          question: '«Con Tab, el lector de pantalla se salta mis textos»',
          answer:
            'Es lo esperado: [[Tab]] recorre los controles, no el contenido. Para leer, los lectores de pantalla tienen un modo de lectura con sus propias teclas: en Narrador, NVDA y JAWS, [[↓]] avanza por el texto y [[H]] salta entre encabezados. No pongas `tabindex="0"` a párrafos ni títulos: añade paradas inútiles para quien navega con teclado. Cuida los encabezados y que cada enlace se entienda por sí solo.',
          answerLink: '',
        },
      ],
    },
    checklist: {
      title: 'Lista de comprobación',
      task: 'Revísala con tu interfaz abierta al lado.',
      progressLabel: 'Progreso de la lista de comprobación',
      of: 'de',
      items: [
        {
          text: 'Recorrí la página entera con [[Tab]] y siempre supe dónde estaba.',
          hint: '2.4.7 · empieza por aquí',
        },
        {
          text: 'Los estilos de foco usan `:focus-visible` (o `focus-visible:` en Tailwind).',
          hint: 'Excepción: campos de texto, donde `:focus` es correcto.',
        },
        {
          text: 'El indicador tiene 3:1 de contraste en todos los fondos donde aparece.',
          hint: '1.4.11 · revisa marca, oscuro y fotos',
        },
        {
          text: 'Hay un `outline` transparente debajo de cada foco hecho con sombras o fondos.',
          hint: 'Modo de alto contraste de Windows',
        },
        {
          text: 'Ninguna cabecera, banner o chat tapa el elemento enfocado.',
          hint: '2.4.11 · prueba con Tab y con Shift + Tab',
        },
        {
          text: 'Al cerrar modales el foco vuelve al botón que los abrió.',
          hint: '2.4.3',
        },
        {
          text: 'Pestañas, menús y listas usan un solo Tab y flechas dentro.',
          hint: 'Patrones ARIA del W3C',
        },
        {
          text: 'Hay un enlace «Saltar al contenido» que aparece al recibir el foco.',
          hint: '2.4.1 · esta página tiene uno',
        },
      ],
    },
    skills: {
      number: '09 · Skills para agentes',
      title: 'Llévatelo a tu proyecto',
      paragraphs: [
        'Nueve skills de código abierto, con licencia MIT, para agentes de programación. Detectan si el proyecto usa CSS, Tailwind o shadcn/ui y cargan la skill adecuada para diseñar, revisar o arreglar el foco.',
      ],
      install: {
        tabsLabel: 'Forma de instalación',
        cliTab: 'skills CLI',
        claudeTab: 'Claude Code',
        copyCommand: 'Copiar el comando',
        of: 'de',
        claudeHint:
          'Claude Code recibe los comandos de uno en uno: copia y pega cada uno por separado.',
      },
      more: {
        label: 'Más: ',
        separator: ' · ',
        links: [{ text: 'las skills en GitHub' }, { text: 'la página en skills.sh' }],
      },
    },
    closing: {
      title: '¿Sabes dónde está el foco en tu interfaz ahora mismo?',
      paragraph:
        'Si la respuesta es «depende», pulsa [[Tab]] en tu producto y recórrelo de principio a fin. Es la prueba de accesibilidad más rápida que existe, y la que más dice.',
      link: 'Volver al contenido',
    },
  },
} as const);

type Localized<T> = T extends readonly unknown[]
  ? { [Key in keyof T]: Localized<T[Key]> }
  : T extends object
    ? { [Key in keyof T]: Localized<T[Key]> }
    : string;
type MessageShape = Localized<typeof es>;

export const en = protectCriteria({
  title: 'Where is the focus',
  description:
    'People who use a keyboard have no pointer. The focus indicator is what shows them where they are, so it deserves the same care as any other component state.',
  heroEyebrow: 'Visible focus · WCAG 2.2 · CSS and Tailwind',
  heroTabHint: 'You can move through this page with [[Tab]]. Try it.',
  heroMeta: '8 arguments · 6 labs · examples in CSS and Tailwind v4',
  heroTitleBefore: '',
  heroTitleRinged: 'Focus',
  heroTitleAfter: ' is design too',
  tocLabel: 'Contents',
  tocEntry01: 'The premise',
  tocEntry02: 'What the rules ask for',
  tocEntry03: 'Keyboard, not click',
  tocEntry04: 'Designing the indicator',
  tocEntry05: 'Beyond the ring',
  tocEntry06: 'Nothing should cover it',
  tocEntry07: 'Where focus goes',
  tocEntry08: 'Frequently asked questions',
  tocEntry09: 'Take it to your project',
  heroSkillsLink: 'Install the skills in your project',
  ogImageAlt: 'Blue brand square and the title “Where is the focus”.',
  skipLink: 'Skip to content',
  languageLabel: 'Language',
  themeLabel: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  notFound: {
    title: 'Page not found',
    description: "This page doesn't exist. Go back to the homepage to keep reading.",
    home: 'Go to the homepage',
  },
  codeExample: {
    copy: 'Copy',
    copied: 'Copied',
    selectAndCopy: 'Select and copy',
    language: 'Example language',
  },
  footerName: 'Francisco Valle',
  footerRole: 'Front-end web developer',
  footer: {
    social: ['cescovalle.com', 'GitHub'],
    referencesTitle: 'References',
    references: [
      'WCAG 2.4.7 Focus visible',
      'WCAG 2.4.11 Focus not obscured',
      'WCAG 1.4.11 Non-text contrast',
      'WCAG 2.4.13 Focus appearance',
      'WCAG 2.4.3 Focus order',
      'WCAG 2.4.1 Bypass blocks',
      'Sara Soueidan: focus indicators',
      'Vercel: Web Interface Guidelines',
      'W3C: ARIA patterns',
      'Tailwind: states',
      'shadcn/ui: theming',
      'MDN: :focus-visible',
    ],
    closingLine: 'Examples in CSS and Tailwind CSS v4.',
  },
  sections: {
    premise: {
      number: '01 · The premise',
      title: 'The problem isn’t focus.',
      soft: 'It’s the ring nobody designed.',
      intro:
        'Almost every complaint about focus has the same origin: the browser’s default outline appears after every click and matches nothing. The usual reaction is to remove it with one line of CSS. That solves the visual complaint, but leaves people who use a keyboard, a screen reader or other assistive technology with no way to tell where they are.',
      lead: 'There’s a better way, and it usually costs less than the argument: show focus only when it’s needed and design it like any other state.',
      failTitle: 'What usually goes wrong',
      failures:
        'The outline is removed with `outline: none` and nothing replaces it.|The indicator is only a subtle color change, below 3:1 contrast.|A sticky header or a banner covers the focused element.|When a modal closes or an item is deleted, focus drops to the top of the page.',
      goodTitle: 'What works',
      good: '`:focus-visible` shows the indicator for keyboard users, not after a click.|A double ring, light and dark, keeps contrast on any background.|`scroll-padding` reserves the space taken by fixed elements.|Focus moves on purpose: to the new heading, the next item or the button that opened something.',
    },
    rules: {
      number: '02 · What the rules ask for',
      title: 'Visible, uncovered, with enough contrast',
      intro:
        'WCAG doesn’t require a blue box. It asks for three things: that focus can be seen, that nothing covers it and that it stands out from what surrounds it. The shape is a design decision.',
      criterionTitles: 'Focus visible|Focus not obscured|Non-text contrast|Focus appearance',
      criterionText:
        'Everything operable by keyboard has a visible indicator. Removing the outline with nothing in its place is a failure.|New in 2.2. The focused element can’t be fully hidden by sticky headers, banners or chat widgets.|The indicator needs 3:1 against the colors next to it.|Optional, but a good benchmark: an area at least as large as a 2 px perimeter, and 3:1 between the focused and unfocused states.',
      legend: 'How to read the lab results',
      level: 'Level',
      stateLabels: 'Pass|Partial|Fail',
      stateText:
        'meets the criterion|meets AA but not AAA, or only on part of the surface|fails an AA criterion',
      more: 'The W3C “Understanding” pages explain each criterion with examples and techniques. They’re linked from each card’s title.',
    },
    focusVisible: {
      number: '03 · Keyboard, not click',
      title: 'Show it only when it’s needed',
      paragraphs: [
        '`:focus` matches whenever an element receives focus, including on click. `:focus-visible` matches only when the browser decides the person needs to see it: when using the keyboard, or when a script moves focus after keyboard use. Every current browser has supported it since 2022.',
        'This selector change solves most complaints: mouse users stop seeing rings after every click, and keyboard users keep them.',
      ],
      more: {
        label: 'More: ',
        separator: ' · ',
        links: [
          {
            text: ':focus-visible on MDN',
          },
          {
            text: 'Vercel, “Clear focus” in the Web Interface Guidelines',
          },
        ],
      },
      lab1: {
        title: 'Lab 1',
        task: 'Click both buttons. Then move through them with [[Tab]].',
        tags: [':focus', ':focus-visible'],
        save: 'Save changes',
        initial: 'You haven’t interacted with the buttons yet.',
        outcomes: ['As expected', 'Annoying'],
        buttonWith: ['Button', 'with'],
        inputMethods: ['the mouse', 'the keyboard'],
        ringOutcomes: ['the ring is visible', 'the ring is hidden'],
      },
    },
    ring: {
      number: '04 · Designing the indicator',
      title: 'A ring designed for the background it lives on',
      paragraphs: [
        'A single-color ring works on one background and disappears on another. On the brand color its contrast can drop to 1:1. The double ring has a light band and a dark band, so at least one of them always contrasts with the background.',
        'Dashed or dotted styles are also valid on flat colors. On a photo, their gaps let the image through and the outline breaks up. Try the combinations and copy the result.',
      ],
      more: {
        label: 'More: ',
        links: [
          {
            text: 'Sara Soueidan, “A guide to designing accessible, WCAG-conformant focus indicators”',
          },
        ],
        after: ', with the black-and-white indicator tested on several backgrounds.',
      },
      pull: 'If you use shadcn/ui, check the `--ring` token.',
      pullParagraph:
        'shadcn components draw focus with `--ring`, and in the neutral theme it’s a light gray (`oklch(0.708 0 0)`) that gives about 2.6:1 on white. That’s below the 3:1 required by 1.4.11. Several components also apply it with transparency (`ring-ring/50`), which lowers contrast further. Changing the token and adding the states this page uses is enough.',
      pullMore: {
        label: 'More: ',
        links: [{ text: 'tokens and theming in shadcn/ui' }],
      },
      lab2: {
        title: 'Lab 2',
        task: 'Adjust the indicator and see whether it passes on each background.',
        save: 'Save changes',
        preview: 'preview with focus active',
        style: 'Style',
        styles: ['Solid', 'Dashed', 'Dotted', 'Double ring'],
        color: 'Color',
        colors: ['Blue', 'Ink', 'White', 'Pastel'],
        background: 'Background',
        backgrounds: ['Light', 'Dark', 'Brand', 'Photo'],
        width: 'Width',
        offset: 'Offset',
        state: ['Pass', 'Partial', 'Fail'],
        contrast: 'Contrast',
        between: 'between',
        and: 'and',
        contrastOk: '1.4.11 asks for 3:1 against the background',
        contrastWarn: 'reaches 3:1 in some areas of the image but not in others',
        contrastBad: 'below the 3:1 required by 1.4.11',
        widthOk: '2.4.13 asks for at least a 2 px perimeter',
        widthWarn: 'meets 2.4.7, but not the 2 px benchmark of 2.4.13 (AAA)',
        dashed: 'Dashed',
        dotted: 'Dotted',
        photoStyle: 'the gaps let the image through and the outline breaks up',
        flatStyle: 'reads well on a flat color',
        note: 'In Tailwind v4, `outline-hidden` leaves a transparent outline that still shows up in high contrast mode; `outline-none` removes it completely.',
      },
    },
    beyondRing: {
      number: '05 · Beyond the ring',
      title: 'Any clear change works',
      paragraphs: [
        'WCAG requires that you can see where focus is, not that there’s a ring. A line, a fill or a frame is fine if it meets four conditions: 3:1 contrast between states, more than a change of hue, a look distinct from hover, and nothing cutting it off.',
        'Move through the six pieces with [[Tab]] and compare them with the mouse. All of them keep a transparent outline underneath for high contrast mode.',
      ],
      more: {
        label: 'More: ',
        links: [{ text: 'how to measure area and contrast in 2.4.13' }],
      },
      gallery: {
        code: { trigger: 'View code' },
        field: {
          label: 'Email',
          placeholder: 'name@company.com',
          title: 'Line that grows under the field',
          description:
            'The underline is the only visual focus indicator: it goes from 1.5 px gray to 3 px of color. In text fields it also appears on click because it shows where you’re typing. For 2.4.13 it would need to reach about 5 px.',
        },
        button: {
          label: 'Download report',
          title: 'Button that inverts',
          description:
            'The outline button fills with the text color. The change covers the whole surface and exceeds the AAA criterion without adding anything around it.',
        },
        nav: {
          label: 'Navigation example',
          links: ['Home', 'Products', 'Pricing', 'Help'],
          title: 'Partial and full underline',
          description:
            'With the mouse a short stroke appears. With the keyboard the underline covers the whole word and the text changes color, so hover and focus are never confused.',
        },
        highlight: {
          lead: 'Read the ',
          first: 'shipping terms',
          between: ' or contact ',
          second: 'support',
          end: ' if your order doesn’t arrive.',
          title: 'Highlighter on text links',
          description:
            'A color fill covers the link at once and the text turns white to keep contrast. It reads like a marker pen.',
        },
        viewfinder: {
          plan: 'Team plan',
          details: 'Up to 25 people · yearly',
          title: 'Viewfinder corners',
          description:
            'Four brackets, like a camera’s autofocus frame, close in on the card. They mark the position with less weight than a full frame.',
        },
        overlay: {
          ariaLabel: 'View route: Valle Nevado',
          action: 'View route →',
          title: 'Overlay on the image',
          description:
            'A color veil covers the image, with the action written on it. With the keyboard it adds a white inner border to tell it apart from hover.',
        },
      },
    },
    obscured: {
      number: '06 · Nothing should cover it',
      title: 'Visible also means in view',
      paragraphs: [
        'When you press [[Tab]], the browser only scrolls if the next element is out of view. A sticky header or a cookie banner is inside the view, so the element can end up underneath without the browser noticing. `scroll-padding` tells it how much space is occupied.',
        'The second case is Windows high contrast mode: it removes shadows and backgrounds, and focus made only with `box-shadow` disappears. A transparent outline saves it, because the system paints it with its own color.',
      ],
      more: {
        label: 'More: ',
        separator: ' · ',
        links: [
          { text: '2.4.11 Focus not obscured (minimum)' },
          { text: '2.4.12 (enhanced)' },
          { text: 'forced-colors on MDN' },
        ],
      },
      lab3: {
        title: 'Lab 3',
        task: 'Press [[Tab]] to reach the shop and keep going. Go back with [[Shift]] + [[Tab]].',
        toggle: 'Apply scroll-padding',
        shop: 'Shop',
        cart: 'Cart (2)',
        cookie: 'We use cookies to remember your cart.',
        accept: 'Accept',
        initial: 'No product has focus yet.',
        status: {
          completeLabel: 'Pass',
          complete: 'is fully visible.',
          partialLabel: 'Partial',
          partial: 'is partly covered: meets 2.4.11 (AA), but not 2.4.12 (AAA).',
          coveredLabel: 'Fail',
          covered: 'is fully covered. Fails 2.4.11.',
        },
      },
      lab4: {
        title: 'Lab 4',
        task: 'Move through the three buttons. Turn on the simulation and repeat.',
        toggle: 'Simulate high contrast',
        buttons: ['Shadow only', 'Transparent outline + shadow', 'Background change only'],
        pass: 'Pass',
        fail: 'Fail',
        initial: 'No button has focus yet.',
        normal: ': outside high contrast mode it looks fine.',
        transparentOutline: ': the system paints the transparent outline.',
        indicatorMissing: ': without shadows or backgrounds, focus disappears.',
        note: 'This is an approximation. To test it for real: Chrome or Edge DevTools, Rendering panel, “Emulate CSS media feature forced-colors”.',
      },
    },
    movement: {
      number: '07 · Where focus goes',
      title: 'When the screen changes, decide where focus goes',
      paragraphs: [
        'When a modal opens, the view changes or an item is deleted, whatever had focus may disappear. If nobody decides where it goes, the browser leaves it at the top of the page. Moving focus is required (2.4.3); whether it’s visible is decided by `:focus-visible`.',
        'In tabs, menus and toolbars, [[Tab]] enters and leaves the component, and the arrow keys move between options. Only one option has `tabindex="0"` at a time; the rest have `-1`.',
      ],
      pull: 'When a modal closes, focus returns to the button that opened it. With the mouse the ring doesn’t show; with [[Esc]], it does.',
      lab5: {
        title: 'Lab 5',
        task: 'Open the dialog and close it with the mouse. Repeat with [[Enter]] and [[Esc]].',
        triggerFocus: 'Delete project (:focus)',
        triggerFocusVisible: 'Delete project (:focus-visible)',
        initial: 'You haven’t opened the dialog yet.',
        opened: 'Dialog open. Focus is on “Cancel”.',
        closedWith: 'Closed with',
        mouse: 'the mouse',
        keyboard: 'the keyboard',
        focusReturned: 'Focus returned to the button',
        andRing: 'and the ring',
        visible: 'is visible',
        hidden: 'is hidden',
        dialogTitle: 'Delete the “Website redesign” project?',
        dialogDescription:
          '24 files will be deleted. Focus starts on “Cancel” so a repeated Enter doesn’t delete anything.',
        cancel: 'Cancel',
        confirm: 'Delete',
      },
      lab6: {
        title: 'Lab 6',
        task: 'Reach the tabs with [[Tab]], move with [[←]] [[→]] and watch the tabindex change.',
        arrowInstructions: 'Use the left and right arrow keys.',
        tablist: 'Product details',
        tabs: ['Description', 'Dimensions', 'Shipping', 'Reviews'],
        panels: [
          '22-liter backpack in recycled fabric, with a ventilated back.',
          '48 × 30 × 18 cm · 680 g.',
          'Free from €40. Arrives in 48 hours.',
          '4.7 out of 5 from 312 reviews.',
        ],
      },
      more: {
        label: 'More: ',
        separator: ' · ',
        links: [
          { text: '2.4.3 Focus order' },
          { text: 'W3C, keyboard navigation inside components' },
          { text: 'tabs pattern' },
        ],
      },
    },
    objections: {
      number: '08 · Frequently asked questions',
      title: 'What teams usually ask',
      items: [
        {
          question: '“The ring looks ugly”',
          answer:
            'The browser’s default ring isn’t made for any brand. One designed with your design system’s colors, radius and offset fits in the way hover does. If you’re still not convinced, the pieces in section 05 offer alternatives without a ring.',
          answerLink: '',
        },
        {
          question: '“After closing the modal, the button stays highlighted”',
          answer:
            'Focus has to return to the button; otherwise keyboard users end up at the top of the page. With `:focus-visible` that return isn’t visible after a click and is visible after [[Esc]]. You can check it in lab 5.',
          answerLink: '',
        },
        {
          question: '“Hardly anyone uses the keyboard”',
          answer:
            'The keyboard is used by people with reduced mobility, by screen reader, switch and voice control users, and also by many people who fill in forms quickly. And 2.4.7 is level AA, the level accessibility laws usually require.',
          answerLink: '2.4.7',
        },
        {
          question: '“Isn’t changing the button color enough?”',
          answer:
            'Only if the change reaches 3:1 against the previous state and doesn’t rely on hue alone. A 10% tint or a soft shadow won’t get there. Add a shape: a line, thickness, a frame or an icon.',
          answerLink: '',
        },
        {
          question: '“We use a component library”',
          answer:
            'Check which selector it uses. Many apply focus with `:focus` or with their own class, like `.Mui-focusVisible`. Adjust their theme tokens instead of overriding them with global CSS. In Tailwind, replace `focus:` with `focus-visible:`.',
          answerLink: '',
        },
        {
          question: '“With Tab, the screen reader skips my text”',
          answer:
            'That is expected: [[Tab]] moves through controls, not content. Screen readers have a reading mode with its own keys: in Narrator, NVDA and JAWS, [[↓]] moves through the text and [[H]] jumps between headings. Don’t add `tabindex="0"` to paragraphs or headings: it creates useless stops for keyboard users. Take care of your headings, and make sure each link makes sense on its own.',
          answerLink: '',
        },
      ],
    },
    checklist: {
      title: 'Checklist',
      task: 'Work through it with your interface open beside it.',
      progressLabel: 'Checklist progress',
      of: 'of',
      items: [
        {
          text: 'I moved through the whole page with [[Tab]] and always knew where I was.',
          hint: '2.4.7 · start here',
        },
        {
          text: 'Focus styles use `:focus-visible` (or `focus-visible:` in Tailwind).',
          hint: 'Exception: text fields, where `:focus` is correct.',
        },
        {
          text: 'The indicator has 3:1 contrast on every background where it appears.',
          hint: '1.4.11 · check brand, dark and photos',
        },
        {
          text: 'There’s a transparent `outline` under every focus style made with shadows or backgrounds.',
          hint: 'Windows high contrast mode',
        },
        {
          text: 'No header, banner or chat covers the focused element.',
          hint: '2.4.11 · test with Tab and Shift + Tab',
        },
        {
          text: 'When modals close, focus returns to the button that opened them.',
          hint: '2.4.3',
        },
        {
          text: 'Tabs, menus and lists use a single Tab stop and arrow keys inside.',
          hint: 'W3C ARIA patterns',
        },
        {
          text: 'There’s a “Skip to content” link that appears when it receives focus.',
          hint: '2.4.1 · this page has one',
        },
      ],
    },
    skills: {
      number: '09 · Agent skills',
      title: 'Take it to your project',
      paragraphs: [
        'Nine skills for coding agents, open source under the MIT license. They detect whether a project uses CSS, Tailwind or shadcn/ui and load the right skill to design, review or fix focus.',
      ],
      install: {
        tabsLabel: 'Install method',
        cliTab: 'skills CLI',
        claudeTab: 'Claude Code',
        copyCommand: 'Copy the command',
        of: 'of',
        claudeHint: 'Claude Code takes commands one at a time: copy and paste each one separately.',
      },
      more: {
        label: 'More: ',
        separator: ' · ',
        links: [{ text: 'the skills on GitHub' }, { text: 'the page on skills.sh' }],
      },
    },
    closing: {
      title: 'Do you know where focus is in your interface right now?',
      paragraph:
        'If the answer is “it depends”, press [[Tab]] in your product and go through it from start to finish. It’s the fastest accessibility test there is, and the most revealing.',
      link: 'Back to content',
    },
  },
} satisfies MessageShape);
