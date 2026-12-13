#!/usr/bin/env bash
# Auto-detect backend / application technology stack in any repository.
set -euo pipefail

STACKS=()

if [ -f "pom.xml" ] || [ -f "build.gradle" ] || [ -f "build.gradle.kts" ]; then
  if grep -qi "spring-boot" pom.xml build.gradle build.gradle.kts 2>/dev/null; then
    STACKS+=("java-spring-boot")
  elif grep -qi "com.android.application" app/build.gradle* build.gradle* 2>/dev/null; then
    STACKS+=("android-gradle")
  else
    STACKS+=("java-gradle-maven")
  fi
fi

if [ -f "package.json" ]; then
  if grep -qi "@nestjs/core" package.json 2>/dev/null; then
    STACKS+=("nestjs")
  elif grep -qi "\"express\"" package.json 2>/dev/null; then
    STACKS+=("nodejs-express")
  else
    STACKS+=("nodejs")
  fi
fi

if [ -f "requirements.txt" ] || [ -f "pyproject.toml" ]; then
  if grep -qi "fastapi" requirements.txt pyproject.toml 2>/dev/null; then
    STACKS+=("python-fastapi")
  elif grep -qi "django" requirements.txt pyproject.toml 2>/dev/null; then
    STACKS+=("python-django")
  elif grep -qi "flask" requirements.txt pyproject.toml 2>/dev/null; then
    STACKS+=("python-flask")
  else
    STACKS+=("python")
  fi
fi

[ -f "composer.json" ] && STACKS+=("php-laravel")
[ -f "go.mod" ] && STACKS+=("go")
[ -f "Gemfile" ] && STACKS+=("ruby-rails")
ls *.csproj >/dev/null 2>&1 && STACKS+=("dotnet")
[ -f "webapp/index.html" ] || [ -f "index.html" ] && STACKS+=("static-web-frontend")

if [ ${#STACKS[@]} -eq 0 ]; then
  STACKS+=("unknown")
fi

DETECTED=$(IFS=,; echo "${STACKS[*]}")
echo "DETECTED_STACK=$DETECTED"
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "stack=$DETECTED" >> "$GITHUB_OUTPUT"
fi
