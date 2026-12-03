'use strict';

// The app's JSON answers, sent by webship-js's own API steps (`When I send a GET request to "/api/posts"`): a refusal
// read as the app writes it, its error in a property of its own, and a list counted.

const { Then } = require('@cucumber/cucumber');
const { failure } = require('webship-js/tests/step-definitions/webship');
const h = require('./flask-support');

/**
 * The app's last JSON answer had a status, and its error (`error`, worldParameters.flask.errorKey) says a text, as a
 * whole, letter case aside.
 *
 * Example #1: Then the web app should have answered 401 with the error "Sign in first."
 * Example #2: Then the web app should have answered 404 with the error "Post 999 not found."
 * Example #3: And the web app should have answered 400 with the error "title is required."
 * Example #4: But the web app should have answered 403 with the error "Only its author may delete it."
 * Example #5: Then the web app should have answered 404 with the error "Post 1 not found."
 *
 */
Then(/^the web app should have answered (\d{3}) with the error "([^"]*)"$/, function (status, text) {
  const answer = h.lastAnswer(this.page);
  const key = h.settings(this).errorKey;
  const said = answer.data && typeof answer.data === 'object' ? answer.data[key] : undefined;
  if (String(answer.status) === status && h.normal(said) === h.normal(text)) return;
  throw failure(this.page, `Expected the web app to have answered ${h.requestLine(answer)} with ${status} and the error "${text}", but it answered ${answer.status}${said !== undefined ? ` with the error "${said}"` : ''}.`, {
    found: said === undefined ? h.excerpt(typeof answer.data === 'string' ? answer.data : JSON.stringify(answer.data), 200) : undefined,
    hint: `The error is the answer's "${key}" (worldParameters.flask.errorKey).`,
  });
});

/**
 * The app's last JSON answer lists a number of items in a property ("posts"), an array.
 *
 * Example #1: Then the web app's answer should list 0 "posts"
 * Example #2: Then the web app's answer should list 2 "posts"
 * Example #3: And the web app's answer should list 1 "posts"
 * Example #4: But the web app's answer should list 3 "items"
 * Example #5: Then the web app's answer should list 1 "users"
 *
 */
Then(/^the web app's answer should list (\d+) "([^"]+)"$/, function (count, key) {
  const answer = h.lastAnswer(this.page);
  const list = answer.data && typeof answer.data === 'object' ? answer.data[key] : undefined;
  if (Array.isArray(list) && list.length === Number(count)) return;
  throw failure(this.page, `Expected the web app's answer to ${h.requestLine(answer)} to list ${count} "${key}", but it ${Array.isArray(list) ? `lists ${list.length}` : `has no list "${key}"`}.`, {
    found: h.excerpt(JSON.stringify(answer.data), 200), hint: 'Name the property of the answer that holds the list.',
  });
});
