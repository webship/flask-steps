"""The demo of this pack: the official tutorial app (Flaskr, from pallets/flask examples/tutorial at the line's tag,
fetched at each build and never copied here) with the pack's own small JSON blueprint registered on it. Flaskr's own
code is not changed: this factory calls Flaskr's and adds the blueprint. gunicorn serves `app:create_app()`."""
from flaskr import create_app as flaskr_app

from webship_api import api


def create_app(test_config=None):
    app = flaskr_app(test_config)
    app.register_blueprint(api)
    return app
