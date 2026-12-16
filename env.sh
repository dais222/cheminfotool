# cheminfotool の開発環境を有効にする:  source env.sh
# uv 本体・Python・パッケージのキャッシュ・Node.js をすべてこのフォルダ内に置く。
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]:-${(%):-%x}}")" && pwd)"
export UV_CACHE_DIR="$ROOT/.tools/uv-cache"
export UV_PYTHON_INSTALL_DIR="$ROOT/.tools/python"
export UV_PYTHON_PREFERENCE=only-managed
export npm_config_cache="$ROOT/.tools/npm-cache"
export PATH="$ROOT/.tools/uv/bin:$ROOT/.venv/bin:$PATH"
