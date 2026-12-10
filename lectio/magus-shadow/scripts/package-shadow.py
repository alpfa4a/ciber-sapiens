#!/usr/bin/env python3
"""Create a standalone MAGUS Shadow 01 delivery without overwriting files."""

import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parent.parent
FILES = {
    "magus_token-puro.html": "index.html",
    "magus-shadow/pure/app.bundle.js": "magus-shadow/pure/app.bundle.js",
    "magus-shadow/pure/MARKED-LICENSE.txt": "magus-shadow/pure/MARKED-LICENSE.txt",
}
README = """# MAGUS Shadow 01

Abra `index.html` en un navegador o sirva esta carpeta mediante HTTP con
codificación UTF-8. La aplicación procesa el contenido localmente y no necesita
descargar bibliotecas para funcionar. Mantenga juntos los archivos de esta
carpeta; `magus-shadow/pure/app.bundle.js` es necesario para la aplicación.

Esta entrega identifica la aplicación como Shadow 01; utiliza MLS 1.001,
esquema de modelo 1 y formato de archivo 1, que son identidades independientes.
No implementa el MLS 1.0 histórico, MQL, MDS ni migraciones automáticas.
El bundle incluye Marked; su licencia está en
`magus-shadow/pure/MARKED-LICENSE.txt`.

Los navegadores, sistemas y casos comprobados se documentan en el informe
RFC-012 del proyecto de desarrollo. Las pruebas finitas no certifican todos
los entornos ni todas las entradas. El portapapeles depende de permisos y
capacidades del navegador; cuando no admite formato enriquecido se usa texto.
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="Directorio nuevo de la entrega")
    args = parser.parse_args()
    destination = args.destination.resolve()
    if destination.exists():
        parser.error(f"el destino ya existe: {destination}")
    subprocess.run(["node", "scripts/build-pure-bundle.cjs", "--check"],
                   cwd=ROOT, check=True)
    for source in FILES:
        if not (ROOT / source).is_file():
            parser.error(f"falta el archivo de origen: {source}")
    destination.mkdir(parents=True)
    for source, target in FILES.items():
        target_path = destination / target
        target_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / source, target_path)
    (destination / "README.md").write_text(README, encoding="utf-8")
    files = sorted(path for path in destination.rglob("*") if path.is_file())
    manifest = "".join(
        f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.relative_to(destination).as_posix()}\n"
        for path in files
    )
    (destination / "SHA256SUMS").write_text(manifest, encoding="utf-8")
    print(f"Entrega creada: {destination}")


if __name__ == "__main__":
    main()
