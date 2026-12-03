"""The pack's own JSON blueprint on the demo: Flaskr's posts as JSON, and refusals as JSON bodies of their own, so the
JSON steps read what a Flask API answers. Its routes, under /api:
  GET  /api/posts        {"posts": [{"id", "title", "body", "author"}, …], "count": n}
  GET  /api/posts/<id>   the post, or 404 {"error": "Post <id> not found."}
  POST /api/posts        201 the post made; 401 {"error": "Sign in first."} with no account signed in (the session
                         cookie of Flaskr's sign-in); 400 {"error": "<field> is required."} for a missing title or body.
"""
from flask import Blueprint, g, jsonify, request

from flaskr.db import get_db

api = Blueprint('webship_api', __name__, url_prefix='/api')

SELECT = ('SELECT p.id, title, body, username AS author FROM post p JOIN user u ON p.author_id = u.id')


def as_json(row):
    return {'id': row['id'], 'title': row['title'], 'body': row['body'], 'author': row['author']}


@api.get('/posts')
def posts():
    rows = get_db().execute(SELECT + ' ORDER BY p.id').fetchall()
    return jsonify(posts=[as_json(r) for r in rows], count=len(rows))


@api.get('/posts/<int:post_id>')
def post(post_id):
    row = get_db().execute(SELECT + ' WHERE p.id = ?', (post_id,)).fetchone()
    if row is None:
        return jsonify(error=f'Post {post_id} not found.'), 404
    return jsonify(as_json(row))


@api.post('/posts')
def create():
    if g.user is None:
        return jsonify(error='Sign in first.'), 401
    data = request.get_json(silent=True) or {}
    for field in ('title', 'body'):
        if not str(data.get(field) or '').strip():
            return jsonify(error=f'{field} is required.'), 400
    db = get_db()
    cursor = db.execute('INSERT INTO post (title, body, author_id) VALUES (?, ?, ?)', (data['title'], data['body'], g.user['id']))
    db.commit()
    row = db.execute(SELECT + ' WHERE p.id = ?', (cursor.lastrowid,)).fetchone()
    return jsonify(as_json(row)), 201


@api.delete('/posts/<int:post_id>')
def delete(post_id):
    if g.user is None:
        return jsonify(error='Sign in first.'), 401
    db = get_db()
    row = db.execute('SELECT author_id FROM post WHERE id = ?', (post_id,)).fetchone()
    if row is None:
        return jsonify(error=f'Post {post_id} not found.'), 404
    if row['author_id'] != g.user['id']:
        return jsonify(error='Only its author may delete it.'), 403
    db.execute('DELETE FROM post WHERE id = ?', (post_id,))
    db.commit()
    return '', 204
