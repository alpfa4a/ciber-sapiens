# RFC-009

## MLS 1.0 Language Specification

**Estado:** Congelado  
**Número:** RFC-009  
**Versión MLS:** 1.0  
**Compatibilidad:** MAGUS Ultimus Shadow

* * *

# 1\. Objetivo

MLS (Magus Layout Syntax) es un lenguaje ligero de marcado destinado a describir transformaciones Unicode aplicadas sobre texto.

MLS:

-   No es HTML.
-   No es Markdown.
-   No es XML.
-   No es un lenguaje de programación.

Su objetivo es expresar estilos Unicode de forma compacta y anidable.

* * *

# 2\. Principios

MLS 1.0 se basa en cuatro principios:

1.  Legibilidad humana.
2.  Edición manual sencilla.
3.  Procesamiento local.
4.  Compatibilidad hacia adelante.

* * *

# 3\. Sintaxis básica

**Unidad fundamental**: &lt;&lt;estilo:texto&gt;&gt;

**Ejemplo**: &lt;&lt;bold:Hola&gt;&gt; produce → 𝐇𝐨𝐥𝐚

* * *

# 4\. Delimitadores oficiales

| MLS 1.0 reserva | &nbsp; | Delimitador | &nbsp; | Significado |
| :---: | :---: | :---: | :---: | :--- |
| **&lt;&lt; : &gt;&gt;** | &nbsp; | **&lt;&lt;** | &nbsp; | inicio de bloque |
| &nbsp; | &nbsp; | **:** | &nbsp; | separación estilo/contenido |
| &nbsp; | &nbsp; | **&gt;&gt;** | &nbsp; | fin de bloque |
| &nbsp; | &nbsp; | &nbsp; | &nbsp; | &nbsp; |

* * *

# 5\. Gramática EBNF 

| Gramática EBNF |
| :--- |
| document ::= node\* |
| node ::= text | styleBlock  |
| styleBlock ::= "<<" styleName ":" content ">>" |
| content ::= node\*  |
| styleName ::= identifier  |
| identifier ::= letter (letter \| digit \| "\_")\*  |
| text ::= character+ |
| &nbsp; |

* * *

# 6\. Estilos estándar MLS 1.0

Implementación obligatoria.

| MLS 1.0 Estilo estándar | &nbsp; | Produce |
| :--- | :---: | ---: |
| **01.  plain** | &nbsp; | Sin cambios 123 |
| **02.  cursiva** | &nbsp; | 𝐴𝑙𝑡𝑜 123 |
| **03.  sans** | &nbsp; | 𝖡𝖺𝗃𝗈 𝟣𝟤𝟥 |
| **04.  bold** | &nbsp; | 𝐂: 𝟏𝟐𝟑 𝐇𝐨𝐥𝐚 |
| **05.  sans\_bold** | &nbsp; | 𝗗: 𝗛𝗼𝗹𝗮 𝟭𝟮𝟯 |
| **06.  sans\_bold\_italic** | &nbsp; | 𝙀: 𝙙𝙖𝙩𝙤 𝟭𝟮𝟯 |
| **07.  script** | &nbsp; | ℱ𝒶𝓂𝒶 123 |
| **08.  script\_bold** | &nbsp; | 𝓜𝓪𝓷𝓾𝓼𝓬𝓻𝓲𝓽𝓪 𝟭𝟮𝟯 |
| **09.  fraktur** | &nbsp; | ℌ𝔬𝔩𝔞 123 |
| **10.  double\_struck** | &nbsp; | 𝔾𝕒𝕥𝕠 𝟙𝟚𝟛 |
| **11.  monospace** | &nbsp; | 𝙼𝚘𝚗𝚘𝚎𝚜𝚙𝚊𝚌𝚒𝚊𝚍𝚘 𝟷𝟸𝟹 |
| &nbsp; | &nbsp; | &nbsp; |

* * *

# 7\. Bloques anidados

Permitido.

| Bloque anidado |
| :--- |
| &lt;&lt;bold:Hola &lt;&lt;script:mundo&gt;&gt;&gt;&gt; |
| **Produce**: |
| 𝐇𝐨𝐥𝐚 𝓂𝓊𝓃𝒹ℴ |
| **Interpretación**: |
| bold |
| └─ texto |
| └─ script |

* * *

# 8\. Profundidad

MLS 1.0 no establece límite teórico.

Las implementaciones podrán definir:

| MAX\_DEPTH |
| :--- |

para protección interna.

* * *

# 9\. Texto plano

Todo carácter fuera de un bloque MLS se considera:

| TEXT | &nbsp; |
| :--- | :--- |
| &nbsp; | &nbsp; |
| **Ejemplo**: | &nbsp; |
| &nbsp; | Hola mundo |
| **produce**: | &nbsp; |
| &nbsp; | TEXT("Hola mundo") |

* * *

# 10\. Espacios

| Los espacios: | &nbsp; | &nbsp; |
| :--- | :--- | ---: |
| &nbsp; | **" "** | se conservan |
| **Los saltos de línea:** | &nbsp; | &nbsp; |
| &nbsp; | **\\n** | se conservan |
| **Las tabulaciones:** | &nbsp; | &nbsp; |
| &nbsp; | **\\t** | se conservan |

* * *

# 11\. Estilo desconocido

| Ejemplo: | &lt;&lt;dragon:hola&gt;&gt; |
| :--- | :--- |
| Resultado esperado: | **ERROR: Estilo "dragon" no válido** |
| &nbsp; | &nbsp; |

La implementación podrá:

-   mostrar advertencia
-   ignorar transformación
-   mantener contenido

pero nunca eliminar texto.

* * *

# 12\. Bloque sin cerrar

| Ejemplo: | &lt;&lt;bold:hola |
| :--- | :--- |
| Debe generar: | **ERROR\_UNCLOSED\_BLOCK: 1 marcador(es) sin cerrar** |
| &nbsp; | &nbsp; |

* * *

# 13\. Bloque vacío

No permitido.

| Ejemplo: | &lt;&lt;bold:&gt;&gt; |
| :--- | :--- |
| Resultado: | **EMPTY\_BLOCK: El bloque no puede estar vacío** |
| &nbsp; | &nbsp; |

* * *

# 14\. AST mínimo

Todo parser MLS debe producir:

- DocumentNode

- TextNode

- StyleNode

* * *

# 15\. Contrato Shadow

Las implementaciones Shadow deberán exponer:

- Plain Text

- tokenCount

- blockCount

- maxDepth

como mínimo.

* * *

# 16\. Compatibilidad MLS 1.x

Se garantiza:

- ✅ Sintaxis de bloques

- ✅ Estilos estándar

- ✅ Anidamiento

- ✅ AST básico

No se garantiza:

- ❌ MQL

- ❌ MDS

- ❌ Macros

- ❌ Plug-ins

- ❌ Context Composition

* * *

# 17\. Extensiones futuras

Reservado para:

- **MLS 1.1**

- **MLS 1.2**

- **MLS 2.0**

* * *

# Estructura de pruebas

# V-001 a V-050

* * *

## Grupo A

### Léxico básico

| V-001 | &nbsp; | Plain Text |
| :--- | :--- | :--- |
| Hola mundo | &nbsp; | Debe producir: **1 TEXT.** |
| &nbsp; | &nbsp; |

* * *

| V-002 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:hola&gt;&gt; | &nbsp; | Debe producir: **1 bloque.** |
| &nbsp; | &nbsp; |

* * *

| V-003 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;cursiva:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-004 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;sans:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-005 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;sans\_bold:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-006 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;sans\_bold\_italic:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-007 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;script:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-008 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;script\_bold:hola&gt;&gt; | &nbsp; | Transformación válida. |
| &nbsp; | &nbsp; |

* * *

| V-009 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;fraktur:hola mundo&gt;&gt; | &nbsp; | Debe conservar espacios. |
| &nbsp; | &nbsp; |

* * *

| V-010 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;double\_struck:hola123&gt;&gt; | &nbsp; | Debe conservar números. |
| &nbsp; | &nbsp; |

* * *

## Grupo B

### Estructura

| V-011 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:&gt;&gt; | &nbsp; | Bloque vacío. |
| &nbsp; | &nbsp; |

* * *

| V-012 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:a&gt;&gt; | &nbsp; | Profundidad 1. |
| &nbsp; | &nbsp; |

* * *

| V-013 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:&lt;&lt;script:a&gt;&gt;&gt;&gt; | &nbsp; | Profundidad 2. |
| &nbsp; | &nbsp; |

* * *

| V-014 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:&lt;&lt;script:&lt;&lt;sans:a&gt;&gt;&gt;&gt;&gt;&gt; | &nbsp; | Profundidad 3. |
| &nbsp; | &nbsp; |

* * *

| V-015 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| Texto &lt;&lt;bold:a&gt;&gt; texto | &nbsp; | Texto mixto. |
| &nbsp; | &nbsp; |

* * *

| V-016 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:a&gt;&gt;&lt;&lt;script:b&gt;&gt; | &nbsp; | Bloques consecutivos. |
| &nbsp; | &nbsp; |

* * *

| V-017 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:a&gt;&gt;<br>&lt;&lt;script:b&gt;&gt; | &nbsp; | Multilínea. |
| &nbsp; | &nbsp; |

* * *

| V-018 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:<br>hola<br>&gt;&gt; | &nbsp; | Saltos internos. |
| &nbsp; | &nbsp; |

* * *

| V-019 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:&aacute;&eacute;&iacute;&oacute;&uacute;&gt;&gt; | &nbsp; | Unicode latino. |
| &nbsp; | &nbsp; |

* * *

| V-020 | &nbsp; | Estilo estándar |
| :--- | :--- | :--- |
| &lt;&lt;bold:&#x4F60;&#x597D;&gt;&gt; | &nbsp; | Unicode internacional. |
| &nbsp; | &nbsp; |

* * *

## Grupo C

### Gestión de errores

| V-021 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;bold:hola | &nbsp; | Bloque sin cerrar. |
| &nbsp; | &nbsp; |

* * *

| V-022 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| bold:hola&gt;&gt; | &nbsp; | Bloque sin apertura. |
| &nbsp; | &nbsp; |

* * *

| V-023 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;:hola&gt;&gt; | &nbsp; | Bloque sin estilo. |
| &nbsp; | &nbsp; |

* * *

| V-024 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;dragon:hola&gt;&gt; | &nbsp; | Estilo desconocido. |
| &nbsp; | &nbsp; |

* * *

| V-025 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;&lt;&lt;bold:hola&gt;&gt; | &nbsp; | Inicio duplicado. |
| &nbsp; | &nbsp; |

* * *

| V-026 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;bold:hola&gt;&gt;&gt;&gt; | &nbsp; | Cierre extra. |
| &nbsp; | &nbsp; |

* * *

| V-027 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt;bold&gt;&gt; | &nbsp; | Falta separador y texto. |
| &nbsp; | &nbsp; |
* * *

| V-028 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &lt;&lt; &gt;&gt; | &nbsp; | Bloque mal formado. |
| &nbsp; | &nbsp; |

* * *

| V-029 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| &nbsp; | &nbsp; | Documento vacío. |
| &nbsp; | &nbsp; |

* * *

| V-030 | &nbsp; | Gestión de errores |
| :--- | :--- | :--- |
| "&nbsp;&nbsp;" | &nbsp; | Solo espacios. |
| &nbsp; | &nbsp; |

* * *

## Grupo D

### Estadísticas Shadow

| Estadísticas | &nbsp; | Shadow |
| :--- | :--- | :--- |
| **V-031** | &nbsp; |    1 bloque. |
| **V-032** | &nbsp; |    2 bloques. |
| **V-033** | &nbsp; |    3 bloques. |
| **V-034** | &nbsp; |   10 bloques. |
| **V-035** | &nbsp; |  100 caracteres visibles. |
| **V-036** | &nbsp; | 1000 caracteres visibles. |
| **V-037** | &nbsp; | Profundidad  1. |
| **V-038** | &nbsp; | Profundidad  2. |
| **V-039** | &nbsp; | Profundidad  5. |
| **V-040** | &nbsp; | Profundidad 10. |
| &nbsp; | &nbsp; |

* * *

## Grupo E

### Regresión Unicode

| Regresión | &nbsp; | Unicode |
| :--- | :--- | :--- |
| **V-041** | &nbsp; | bold. |
| **V-042** | &nbsp; | sans. |
| **V-043** | &nbsp; | sans\_bold. |
| **V-044** | &nbsp; | sans\_bold\_italic. |
| **V-045** | &nbsp; | script. |
| **V-046** | &nbsp; | script\_bold. |
| **V-047** | &nbsp; | fraktur. |
| **V-048** | &nbsp; | double\_struck. |
| **V-049** | &nbsp; | double\_struck. |
| &nbsp; | &nbsp; |

* * *

**V-050**

**Documento mixto con todos los estilos**

Texto plano  →  Sin transformar.

&lt;&lt;cursiva:A: Cursiva 123&gt;&gt;  →  𝐴: 𝐶𝑢𝑟𝑠𝑖𝑣𝑎 123

&lt;&lt;sans:B: Sans 123&gt;&gt;  →  𝖡: 𝖲𝖺𝗇𝗌 𝟣𝟤𝟥

&lt;&lt;bold:C: Bold 123&gt;&gt;  →  𝐂: 𝐁𝐨𝐥𝐝 𝟏𝟐𝟑

&lt;&lt;sans\_bold:D: Sans bold 123&gt;&gt;  →  𝗗: 𝗦𝗮𝗻𝘀 𝗯𝗼𝗹𝗱 𝟭𝟮𝟯

&lt;&lt;sans\_bold\_italic:E: Sans bold italic 123&gt;&gt;  →  𝙀: 𝙎𝙖𝙣𝙨 𝙗𝙤𝙡𝙙 𝙞𝙩𝙖𝙡𝙞𝙘 𝟭𝟮𝟯

&lt;&lt;script:F: Script 123&gt;&gt;  →  ℱ: 𝒮𝒸𝓇𝒾𝓅𝓉 123

&lt;&lt;fraktur:G: Fraktur 123&gt;&gt;  →  𝔊: 𝔉𝔯𝔞𝔨𝔱𝔲𝔯 123

&lt;&lt;double\_struck:H: Doble trazo 123&gt;&gt;  →  ℍ: 𝔻𝕠𝕓𝕝𝕖 𝕥𝕣𝕒𝕫𝕠 𝟙𝟚𝟛

&lt;&lt;monospace:I: Monoespaciado 123&gt;&gt;  →  𝙸: 𝙼𝚘𝚗𝚘𝚎𝚜𝚙𝚊𝚌𝚒𝚊𝚍𝚘 𝟷𝟸𝟹

Resultado esperado:

-   Sin errores.
-   AST válido.
-   Estadísticas coherentes.
-   Transformación Unicode correcta.

* * *