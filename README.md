# flask-steps

Cucumber step definitions for Flask web apps, for [webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD
browser automation harness built on Playwright and Cucumber-js.

A Flask app signs its users up and in through its own forms, tells them what happened in flash messages, refuses with
Werkzeug's own error pages (404, 403, 405), keeps who is signed in in a session cookie, and often answers in JSON too.
The steps register, sign in and out, write and change what the app keeps, read its messages and refusals as a person
reads them, check its session cookie, and read its JSON answers. No step phrase names the framework.

The steps, their features, the demo on two lines of Flask and CI come with the first release, `2.0.0`.
