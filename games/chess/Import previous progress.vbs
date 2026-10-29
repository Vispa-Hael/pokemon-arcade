Option Explicit
Dim shell, files, folder
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
folder = files.GetParentFolderName(WScript.ScriptFullName)
shell.Run "wscript.exe " & Chr(34) & folder & "\Play Pokemon Chess.vbs" & Chr(34) & " /import", 1, False
