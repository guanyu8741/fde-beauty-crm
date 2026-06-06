@echo off
chcp 65001 >nul
echo CHECK_START > "%USERPROFILE%\Desktop\python_check_result.txt"
python --version >> "%USERPROFILE%\Desktop\python_check_result.txt" 2>&1
echo PYTHON_EXIT_CODE=%ERRORLEVEL% >> "%USERPROFILE%\Desktop\python_check_result.txt"
py --version >> "%USERPROFILE%\Desktop\python_check_result.txt" 2>&1
echo PY_EXIT_CODE=%ERRORLEVEL% >> "%USERPROFILE%\Desktop\python_check_result.txt"
where python >> "%USERPROFILE%\Desktop\python_check_result.txt" 2>&1
echo CHECK_END >> "%USERPROFILE%\Desktop\python_check_result.txt"
