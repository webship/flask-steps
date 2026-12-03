#!/usr/bin/env bash
# The demo of this pack for one line of Flask, made from nothing at each run, in Python 3.13's official image (by its
# digest): the official tutorial app, Flaskr, fetched from pallets/flask's examples/tutorial at the line's tag (never
# copied into this pack), this pack's demo/ beside it (app.py: Flaskr's factory with the pack's JSON blueprint,
# webship_api.py), the packages of demo/packages.json installed at their exact versions in a venv, its database made
# empty (flask init-db). Then gunicorn serves it as the container's main process, under an init, so a stop reaches it:
#   3.1.3   Flask 3.1.3, the latest: http://127.0.0.1:8700
#   2.3.3   Flask 2.3.3, the last of 2: http://127.0.0.1:8701
# The app and pip's cache are in demo-app/ (remove-demo.sh removes them).
#
#   bash .github/scripts/build-demo.sh 3.1.3|2.3.3
set -euo pipefail
LINE="${1:-3.1.3}"
case "${LINE}" in
  3.1.3) PORT=8700 ;;
  2.3.3) PORT=8701 ;;
  *) echo "No line ${LINE}: the demo has 3.1.3 and 2.3.3." ; exit 1 ;;
esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IMAGE='docker.io/library/python@sha256:168d3a5d10f2152f8e8d77b6843ac82c22a846cfefeef7afdf9aa630404e82a7'
PACKAGES="$(node -p "require('${ROOT}/demo/packages.json').lines['${LINE}'].join(' ')")"
WORK="${ROOT}/demo-app"
APP="${WORK}/${LINE}"
NAME="flask-steps-${LINE//./-}"
now() { date +%s.%N ; }
took() { python3 -c "import sys; print(round(float(sys.argv[2]) - float(sys.argv[1]), 1))" "$1" "$(now)" ; }

docker rm -f "${NAME}" > /dev/null 2>&1 || true
rm -rf "${APP:?}"
mkdir -p "${APP}" "${WORK}/.pip-cache"
s=$(now)
curl -fsSL "https://github.com/pallets/flask/archive/refs/tags/${LINE}.tar.gz" \
  | tar -xz -C "${APP}" --strip-components=3 "flask-${LINE}/examples/tutorial"
cp "${ROOT}/demo/app.py" "${ROOT}/demo/webship_api.py" "${APP}/"
echo "Flask ${LINE}: Flaskr from pallets/flask at ${LINE}, with the pack's demo/, in $(took "${s}") s."

s=$(now)
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -e PIP_CACHE_DIR=/w/.pip-cache -e PIP_DISABLE_PIP_VERSION_CHECK=1 \
  -v "${WORK}:/w" -w "/w/${LINE}" "${IMAGE}" sh -c \
  "python -m venv venv && venv/bin/pip install -q ${PACKAGES} && venv/bin/pip install -q --no-deps . && venv/bin/flask --app flaskr init-db" \
  < /dev/null > "${WORK}/install-${LINE}.log" 2>&1 || { tail -20 "${WORK}/install-${LINE}.log" ; echo "The install failed." ; exit 1 ; }
echo "Its packages (${PACKAGES}) and its empty database in $(took "${s}") s."

s=$(now)
docker run -d --name "${NAME}" --init --user "$(id -u):$(id -g)" -e HOME=/tmp -v "${APP}:/w/${LINE}" -w "/w/${LINE}" \
  -p "127.0.0.1:${PORT}:8000" "${IMAGE}" venv/bin/gunicorn --bind 0.0.0.0:8000 --workers 2 --access-logfile - 'app:create_app()' > /dev/null
up=''
for i in $(seq 1 120) ; do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/" || true)" = 200 ] && { up=1 ; break ; }
  sleep 0.5
done
[ -n "${up}" ] || { docker logs --tail 30 "${NAME}" ; echo "The demo did not answer at http://127.0.0.1:${PORT}." ; exit 1 ; }
echo "The demo of Flask ${LINE} is up after $(took "${s}") s: http://127.0.0.1:${PORT}"
