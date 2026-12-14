@echo off
setlocal

:: Optional first argument: output path (defaults to TableNav.exe next to this script).
:: rebuild.ps1 uses this to build beside a running TableNav.exe, which is locked.
set OUT=%~1
if "%OUT%"=="" set OUT=%~dp0TableNav.exe

:: Use the 64-bit compiler if available, fall back to 32-bit
set CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" set CSC=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe

if not exist "%CSC%" (
    echo ERROR: csc.exe not found. .NET Framework 4 does not appear to be installed.
    exit /b 1
)

echo Building %OUT% ...
"%CSC%" ^
    /target:winexe ^
    /optimize ^
    /win32icon:"%~dp0Logo.ico" ^
    /reference:System.Windows.Forms.dll ^
    /reference:System.Drawing.dll ^
    /reference:System.IO.Compression.dll ^
    /reference:System.IO.Compression.FileSystem.dll ^
    /reference:System.Xml.Linq.dll ^
    /reference:"%~dp0Microsoft.Web.WebView2.Core.dll" ^
    /reference:"%~dp0Microsoft.Web.WebView2.WinForms.dll" ^
    /out:"%OUT%" ^
    "%~dp0TableNav.cs" ^
    "%~dp0AssemblyInfo.cs"

if %ERRORLEVEL% neq 0 (
    echo.
    echo BUILD FAILED. See errors above.
    exit /b 1
)

echo.
echo Build successful!  %OUT% is ready.
echo Run register.bat to add "Open With" support for .csv files.
echo.
