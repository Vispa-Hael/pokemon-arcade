@echo off
cd /d "%~dp0poke-tank"
start "Pokemon Tank" /min node serve.cjs
start "" http://127.0.0.1:4178
