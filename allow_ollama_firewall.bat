@echo off
echo Adding Windows Firewall rule for Ollama (port 11434)...
netsh advfirewall firewall delete rule name="Ollama for Docker" >nul 2>&1
netsh advfirewall firewall add rule name="Ollama for Docker" dir=in action=allow protocol=TCP localport=11434
if %errorlevel% == 0 (
    echo SUCCESS: Firewall rule added. Docker containers can now reach Ollama.
) else (
    echo ERROR: Failed to add rule. Make sure you run this as Administrator.
)
pause
