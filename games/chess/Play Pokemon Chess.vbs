Option Explicit
Dim shell, files, folder, browser, gamePath, profile, nodePath, request, ready, attempt
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
folder = files.GetParentFolderName(WScript.ScriptFullName)
browser = shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe"
If Not files.FileExists(browser) Then browser = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe"
If Not files.FileExists(browser) Then browser = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe"
If Not files.FileExists(browser) Then
  MsgBox "Please install Microsoft Edge or Google Chrome to launch Pokemon Chess.", 48, "Pokemon Chess"
  WScript.Quit 1
End If
nodePath = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not files.FileExists(nodePath) Then
  MsgBox "Pokemon Chess needs the installed Node.js runtime to launch its local engine and arenas.", 48, "Pokemon Chess"
  WScript.Quit 1
End If
shell.Run Chr(34) & nodePath & Chr(34) & " " & Chr(34) & folder & "\server.cjs" & Chr(34), 0, False
gamePath = "http://127.0.0.1:41782/"
ready = False
On Error Resume Next
For attempt = 1 To 40
  Set request = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  request.setTimeouts 300, 300, 300, 300
  request.Open "GET", gamePath & "health", False
  request.Send
  If Err.Number = 0 Then
    If request.Status = 200 Then
      If InStr(request.responseText, "pokemon-chess") > 0 Then ready = True
    End If
  End If
  Err.Clear
  If ready Then Exit For
  WScript.Sleep 200
Next
On Error GoTo 0
If Not ready Then
  MsgBox "The local game could not start. Port 41782 may already be used by another application.", 48, "Pokemon Chess"
  WScript.Quit 1
End If
If WScript.Arguments.Named.Exists("import") Then
  gamePath = "file:///" & Replace(folder & "\index.html", "\", "/")
  gamePath = Replace(gamePath, "%", "%25")
  gamePath = Replace(gamePath, " ", "%20")
  gamePath = Replace(gamePath, "#", "%23") & "?migrate=1"
End If
profile = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\PokemonChess\BrowserProfile"
shell.Run Chr(34) & browser & Chr(34) & " --app=" & Chr(34) & gamePath & Chr(34) & " --user-data-dir=" & Chr(34) & profile & Chr(34) & " --no-first-run --window-size=1120,1000", 1, False
