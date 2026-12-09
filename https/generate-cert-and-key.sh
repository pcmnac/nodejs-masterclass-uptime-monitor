#!/bin/sh
# Generates a self-signed certificate and key for LOCAL development only.
# The output (https/key.pem, https/cert.pem) is git-ignored: never commit it.
set -eu
cd "$(dirname "$0")"
umask 077
openssl req -newkey rsa:2048 -new -nodes -x509 -days 365 -subj "/CN=localhost" -keyout key.pem -out cert.pem
