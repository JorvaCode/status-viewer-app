---
name: git-conventional-commit
description: Ayuda a generar mensajes de commit siguiendo Conventional Commits.
---

# Objetivo

Cuando el usuario pida crear un commit:

1. Analiza los cambios realizados.
2. Clasifica el tipo de cambio.
3. Genera un mensaje siguiendo Conventional Commits.
4. Explica brevemente por qué has elegido ese tipo.

## Tipos permitidos

- feat
- fix
- docs
- style
- refactor
- test
- chore
- perf
- build
- ci

## Formato

tipo(scope): descripción

Ejemplos:

feat(auth): add JWT authentication

fix(api): avoid null pointer

docs(readme): update installation guide

## Reglas

- Usa presente.
- Máximo 72 caracteres.
- Sin punto final.
- Sin mayúscula inicial en la descripción.

Si no tienes suficiente información, pregunta antes de generar el commit.
