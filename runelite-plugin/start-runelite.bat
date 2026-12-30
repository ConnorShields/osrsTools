@echo off
rem Double-click to start RuneLite with the OSRS Tools plugin.
cd /d "%~dp0"
call gradlew.bat run
if errorlevel 1 pause
