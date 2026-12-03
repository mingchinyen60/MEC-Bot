Attribute VB_Name = "MercuryPNParser"
Option Explicit

' =============================================================================
' Mercury Electronic (mercury-crystal.com) - Sales P/N Parser for Excel VBA
' Supports internal ERP prefixes (FX, FH, FG, FM, FV, FO, FF) + raw customer P/Ns
' Works on all 6 product families (Quartz Crystal, Clock Oscillator, VCXO,
' TCXO/VCTCXO, OCXO, Crystal Filter) with zero external references required.
'
' Excel Usage Examples (assuming P/N is in cell B6):
'   =MercuryParse(B6)               -> "Clock Oscillator / HDK326" (Family / Series)
'   =MercurySeries(B6)              -> "HDK326"
'   =MercuryFamily(B6)              -> "Clock Oscillator"
'   =MercuryParse(B6, "SubFamily")  -> "Differential LVDS XO"
'   =MercuryParse(B6, "CleanPN")    -> "18HDK3261-E-25.000"
' =============================================================================

' --- Shortcut UDF: Returns Family only (e.g., "Quartz Crystal", "Clock Oscillator") ---
Public Function MercuryFamily(ByVal rawPN As Variant) As String
    MercuryFamily = MercuryParse(rawPN, "Family")
End Function

' --- Shortcut UDF: Returns Series only (e.g., "X32", "M49", "H53", "HDK326") ---
Public Function MercurySeries(ByVal rawPN As Variant) As String
    MercurySeries = MercuryParse(rawPN, "Series")
End Function

' --- Master UDF ---
' mode options:
'   "Both" (default) -> "Family / Series" (e.g., "Quartz Crystal / X32")
'   "Series"         -> "X32"
'   "Family"         -> "Quartz Crystal"
'   "SubFamily"      -> "SMD Crystal (3.2x2.5)" / "Differential LVDS XO"
'   "CleanPN"        -> Strips ERP prefix (FX/FH/...) & trailing description text
Public Function MercuryParse(ByVal rawPN As Variant, Optional ByVal mode As String = "Both") As String
    On Error GoTo ErrHandler

    Dim sRaw As String
    If IsError(rawPN) Or IsNull(rawPN) Or IsEmpty(rawPN) Then
        MercuryParse = ""
        Exit Function
    End If
    sRaw = Trim$(CStr(rawPN))
    If Len(sRaw) = 0 Then
        MercuryParse = ""
        Exit Function
    End If

    ' 1. Extract leading P/N token (stop at space, comma, tab, or full-width comma)
    Dim token As String
    token = ExtractLeadingToken(sRaw)

    ' 2. Detect & strip internal ERP Finished-Goods prefix (FX, FH, FG, FM, FV, FO, FF)
    Dim erpHint As String
    Dim cleanPN As String
    erpHint = ""
    cleanPN = token

    If Len(token) >= 3 And Left$(token, 1) = "F" Then
        Select Case Mid$(token, 2, 1)
            Case "X": erpHint = "Quartz Crystal":   cleanPN = Mid$(token, 3)
            Case "H": erpHint = "Clock Oscillator": cleanPN = Mid$(token, 3)
            Case "G": erpHint = "VCXO":             cleanPN = Mid$(token, 3)
            Case "M": erpHint = "TCXO/VCTCXO":      cleanPN = Mid$(token, 3)
            Case "V": erpHint = "TCXO/VCTCXO":      cleanPN = Mid$(token, 2) ' keep V if FV = VCTCXO
                      If Left$(cleanPN, 2) = "VM" Then
                          ' already starts with VM
                      ElseIf Left$(Mid$(token, 3), 2) = "VM" Then
                          cleanPN = Mid$(token, 3)
                      End If
            Case "O": erpHint = "OCXO":             cleanPN = Mid$(token, 3)
            Case "F": erpHint = "Crystal Filter":   cleanPN = Mid$(token, 3)
        End Select
    End If

    If LCase$(Trim$(mode)) = "cleanpn" Then
        MercuryParse = cleanPN
        Exit Function
    End If

    ' 3. Split cleanPN by "-" to isolate head segment
    Dim parts() As String
    Dim head As String
    parts = Split(cleanPN, "-")
    head = parts(0)

    Dim family As String
    Dim series As String
    Dim subFamily As String
    family = ""
    series = ""
    subFamily = ""

    ' 4. Route by Family (ERP hint first, then structural signature)
    If erpHint = "Quartz Crystal" Then
        ParseCrystal head, series, subFamily
        family = "Quartz Crystal"

    ElseIf erpHint = "Clock Oscillator" Then
        ParseClockOsc head, cleanPN, series, subFamily
        family = "Clock Oscillator"

    ElseIf erpHint = "VCXO" Then
        ParseVCXO head, series, subFamily
        family = "VCXO"

    ElseIf erpHint = "TCXO/VCTCXO" Then
        ParseTCXO head, cleanPN, series, subFamily
        family = "TCXO/VCTCXO"

    ElseIf erpHint = "OCXO" Or Left$(head, 2) = "OC" Then
        ParseOCXO head, series, subFamily
        family = "OCXO"

    ElseIf erpHint = "Crystal Filter" Or IsCrystalFilterToken(head) Then
        ParseCrystalFilter head, series, subFamily
        family = "Crystal Filter"

    Else
        ' Auto-detect when no ERP "F_" prefix is present (raw customer P/N)
        Dim noV As String
        noV = StripLeadingVoltage(head)

        If Left$(head, 2) = "OC" Then
            ParseOCXO head, series, subFamily
            family = "OCXO"
        ElseIf Left$(head, 2) = "VM" Or IsTCXOHead(head) Then
            ParseTCXO head, cleanPN, series, subFamily
            family = "TCXO/VCTCXO"
        ElseIf Left$(noV, 1) = "G" And Len(noV) >= 2 And (IsDigitChar(Mid$(noV, 2, 1)) Or InStr("PDCQT", Mid$(noV, 2, 1)) > 0) Then
            ParseVCXO head, series, subFamily
            family = "VCXO"
        ElseIf (Left$(noV, 1) = "H" And Left$(head, 3) <> "H49" And Left$(head, 3) <> "HUS") Or noV = "SWO" Then
            ParseClockOsc head, cleanPN, series, subFamily
            family = "Clock Oscillator"
        Else
            ParseCrystal head, series, subFamily
            If Len(series) > 0 Then
                family = "Quartz Crystal"
            Else
                family = "Unknown"
                series = head
                subFamily = "Unrecognized Format"
            End If
        End If
    End If

    ' 5. Format Output according to requested mode
    Select Case LCase$(Trim$(mode))
        Case "series", "1"
            MercuryParse = series
        Case "family", "2"
            MercuryParse = family
        Case "subfamily", "4"
            MercuryParse = subFamily
        Case Else '"both", "3"
            MercuryParse = family & " / " & series
    End Select
    Exit Function

ErrHandler:
    MercuryParse = "Error: " & Err.Description
End Function

' =============================================================================
' FAMILY PARSERS
' =============================================================================

Private Sub ParseCrystal(ByVal head As String, ByRef series As String, ByRef subFamily As String)
    ' Longest-prefix match against all 21 official Mercury Crystal holders
    ' Handles mechanical option suffixes like M49G -> M49, H49V -> H49, X32R -> X32
    Dim holders As Variant
    Dim i As Long, h As String
    holders = Array("X3215", "X2012", "ML49", "HUSL", "MP24", "MP25", _
                    "M49", "H49", "HUS", "MP4", "MP5", _
                    "X11", "X21", "X22", "X32", "MJ", "MQ", "U1", "U5", "T26", "T38")

    series = ""
    For i = LBound(holders) To UBound(holders)
        h = CStr(holders(i))
        If Left$(head, Len(h)) = h Then
            series = h
            Exit For
        End If
    Next i

    If series = "" Then series = head

    Select Case series
        Case "X11":          subFamily = "SMD Crystal (1.6x1.2)"
        Case "X21":          subFamily = "SMD Crystal (2.0x1.6)"
        Case "X22":          subFamily = "SMD Crystal (2.5x2.0)"
        Case "X32":          subFamily = "SMD Crystal (3.2x2.5)"
        Case "MJ":           subFamily = "SMD Crystal (5.0x3.2)"
        Case "MQ":           subFamily = "SMD Crystal (7.0x5.0)"
        Case "M49", "ML49":  subFamily = "49US SMD Crystal"
        Case "MP4", "MP5", "MP24", "MP25": subFamily = "SMD Resistance-Weld Crystal"
        Case "H49", "HUS", "HUSL", "U1", "U5": subFamily = "Thru-Hole DIP Crystal"
        Case "X2012", "X3215": subFamily = "32.768kHz SMD Tuning Fork"
        Case "T26", "T38":   subFamily = "32.768kHz Cylinder Crystal"
        Case Else:           subFamily = "Quartz Crystal"
    End Select
End Sub

Private Sub ParseClockOsc(ByVal head As String, ByVal fullCleanPN As String, ByRef series As String, ByRef subFamily As String)
    Dim core As String
    core = StripLeadingVoltage(head)

    ' Check Standard 7050 CMOS "SWO"
    If Left$(core, 3) = "SWO" Then
        series = "SWO"
        subFamily = "Standard CMOS XO (7.0x5.0)"
        Exit Sub
    End If

    ' Split letters and digits from core (e.g. "HDK3261" -> "HDK" + "3261", "H32" -> "H" + "32")
    Dim alphaPart As String, digitPart As String
    SplitAlphaDigits core, alphaPart, digitPart

    ' Handle Differential / High-Freq XOs with 3-digit pkg/pad code + optional 4th OE pad digit (1 or 2)
    ' e.g. HDK3261 -> HDK326, HPK5761 -> HPK576, HCEK5361 -> HCEK536, HPJFN3281 -> HPJFN328
    If Len(digitPart) = 4 And (Right$(digitPart, 1) = "1" Or Right$(digitPart, 1) = "2") Then
        digitPart = Left$(digitPart, 3)
    End If

    series = alphaPart & digitPart

    ' Handle Spread Spectrum (SSXO) Group suffix B/C/D embedded after frequency (e.g. -20.000D-)
    If alphaPart = "HM" Then
        Dim grp As String
        grp = ExtractSSXOGroup(fullCleanPN)
        If Len(grp) > 0 Then series = series & "_" & grp
        subFamily = "Spread Spectrum XO (SSXO / EMI Reduction)"
        Exit Sub
    End If

    ' Classify Clock Oscillator Sub-Family
    Select Case alphaPart
        Case "H":      subFamily = "Standard CMOS XO"
        Case "HY":     subFamily = "Automotive AEC-Q Car-Grade XO (-40~+125C)"
        Case "HU":     subFamily = "Ultra-Low Voltage CMOS XO (1.0V/1.2V)"
        Case "HA":     subFamily = "kHz Low-Power CMOS XO"
        Case "HUA":    subFamily = "32.768kHz Ultra-Low Current XO (6uA)"
        Case "HJN":    subFamily = "Ultra-Low Phase Noise CMOS XO"
        Case "HTF":    subFamily = "Quick-Turn Programmable CMOS XO"
        Case "HS":     subFamily = "Thru-Hole True Sine Wave XO"
        Case "HDK":    subFamily = "Differential LVDS XO (No-PLL, 200fs)"
        Case "HPK":    subFamily = "Differential LVPECL XO (No-PLL, 200fs)"
        Case "HCK":    subFamily = "Differential HCSL XO (No-PLL, 200fs)"
        Case "HCLK":   subFamily = "Differential LPHCSL XO (180fs, Low-Power)"
        Case "HDEK":   subFamily = "Superb Phase Noise LVDS XO (98fs)"
        Case "HPEK":   subFamily = "Superb Phase Noise LVPECL XO (98fs)"
        Case "HCEK":   subFamily = "Superb Phase Noise HCSL XO (98fs)"
        Case "HDJK", "HPJK", "HCJK": subFamily = "High-Freq Differential XO"
        Case "HDRK", "HPRK", "HCRK": subFamily = "High-Freq / Wide-Amp Differential XO"
        Case "HDWH", "HPWH":         subFamily = "Mini 2016/2520 High-Freq Differential XO"
        Case "HDQN", "HPQN", "HTQN": subFamily = "Low-Jitter PLL XO (0.6ps)"
        Case "HDQF", "HPQF", "HTQF": subFamily = "Quick-Turn Programmable XO (1.5GHz)"
        Case "HCDQF", "HCPQF", "HCTQF": subFamily = "Multi-Freq Switchable Quick-Turn XO"
        Case "HDJFN", "HPJFN", "HCJFN", "HQJFN", "HTJFN": subFamily = "Ultra-Low Jitter Quick-Turn XO (150fs, 2.1GHz)"
        Case "HCDJFN", "HCPJFN", "HCCJFN", "HCQJFN", "HCTJFN": subFamily = "Multi-Freq Switchable JFN XO (2.1GHz)"
        Case Else:     subFamily = "Clock Oscillator"
    End Select
End Sub

Private Sub ParseVCXO(ByVal head As String, ByRef series As String, ByRef subFamily As String)
    Dim core As String
    core = StripLeadingVoltage(head)
    series = core

    If InStr(core, "JFN") > 0 Then
        subFamily = "Ultra-Low Jitter Quick-Turn VCXO (150fs, 2.1GHz)"
    ElseIf InStr(core, "QF") > 0 Then
        If Left$(core, 2) = "GC" Then
            subFamily = "Multi-Freq Switchable Quick-Turn VCXO"
        Else
            subFamily = "Quick-Turn Programmable VCXO"
        End If
    ElseIf InStr(core, "QN") > 0 Then
        subFamily = "Low-Jitter Differential/CMOS VCXO (0.6ps)"
    Else
        subFamily = "Standard CMOS VCXO"
    End If
End Sub

Private Sub ParseTCXO(ByVal head As String, ByVal fullCleanPN As String, ByRef series As String, ByRef subFamily As String)
    ' TCXO format: [M|VM][Sub][Pkg][Wave:S|T|P|D|C|Q][Vdd:18V5|33|28|25|18|50|3|5]
    Dim s As String
    s = StripTrailingVoltage(head)

    ' Append -AB if Adapter Board option is present at end of P/N
    If Right$(fullCleanPN, 3) = "-AB" And Right$(s, 3) <> "-AB" Then
        s = s & "-AB"
    End If

    ' Normalize M/VM prefix to match catalog style (V)M... except fixed-TCXO-only series
    If Left$(s, 3) = "MER" Or Left$(s, 2) = "ME" Then
        series = s
        subFamily = "32.768kHz Ultra-Low Current D-TCXO"
    ElseIf Left$(s, 1) = "M" And (Left$(s, 5) = "M211T" Or Left$(s, 5) = "M221T" Or Left$(s, 5) = "M321T" Or Left$(s, 5) = "M531T" Or Left$(s, 5) = "M571T") Then
        series = s
        subFamily = "Enable/Disable CMOS TCXO"
    Else
        If Left$(s, 2) = "VM" Then
            series = "(V)" & Mid$(s, 2)
        ElseIf Left$(s, 1) = "M" Then
            series = "(V)" & s
        Else
            series = s
        End If

        If InStr(series, "MJF") > 0 Then
            subFamily = "Differential Quick-Turn TCXO/VCTCXO (250fs, 2.1GHz)"
        ElseIf InStr(series, "MQN") > 0 Or InStr(series, "MQF") > 0 Then
            subFamily = "Low-Jitter Differential/CMOS TCXO/VCTCXO"
        ElseIf InStr(series, "MTF") > 0 Then
            subFamily = "Low-Cost Programmable CMOS TCXO/VCTCXO"
        ElseIf InStr(series, "S") > 0 Then
            subFamily = "Clipped Sine Wave TCXO/VCTCXO"
        Else
            subFamily = "CMOS TCXO/VCTCXO"
        End If
    End If
End Sub

Private Sub ParseOCXO(ByVal head As String, ByRef series As String, ByRef subFamily As String)
    ' OCXO format: OC13T5 -> OC13T, OC51S3 -> OC51S
    Dim s As String
    s = head
    If Len(s) >= 6 And (Right$(s, 1) = "3" Or Right$(s, 1) = "5") Then
        s = Left$(s, Len(s) - 1)
    End If
    series = s

    Select Case Right$(series, 1)
        Case "E": subFamily = "OCXO (True Sine Wave)"
        Case "S": subFamily = "OCXO (Clipped Sine Wave)"
        Case Else: subFamily = "OCXO (Square Wave)"
    End Select
End Sub

Private Sub ParseCrystalFilter(ByVal head As String, ByRef series As String, ByRef subFamily As String)
    If InStr(head, "MQ") > 0 Then
        series = "MQ"
        subFamily = "SMD Monolithic Crystal Filter (7.0x5.0)"
    ElseIf Right$(head, 3) = "49T" Then
        series = "49T"
        subFamily = "DIP Monolithic Crystal Filter (10.7MHz)"
    ElseIf Right$(head, 2) = "U1" Then
        series = "U1"
        subFamily = "DIP Monolithic Crystal Filter (U1)"
    ElseIf Right$(head, 2) = "U5" Then
        series = "U5"
        subFamily = "DIP Monolithic Crystal Filter (U5)"
    Else
        series = head
        subFamily = "Monolithic Crystal Filter (MCF)"
    End If
End Sub

' =============================================================================
' HELPER UTILITIES (PURE NATIVE VBA - ZERO EXTERNAL DEPENDENCIES)
' =============================================================================

Private Function ExtractLeadingToken(ByVal s As String) As String
    Dim i As Long, ch As String
    s = Trim$(s)
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        If ch = " " Or ch = "," Or ch = vbTab Or ch = ChrW(&HFF0C) Or ch = ";" Then
            ExtractLeadingToken = UCase$(Left$(s, i - 1))
            Exit Function
        End If
    Next i
    ExtractLeadingToken = UCase$(s)
End Function

Private Function StripLeadingVoltage(ByVal s As String) As String
    ' Strip multi-char wide-voltage codes first, then 2-digit, then 1-digit (3 or 5)
    Dim vCodes As Variant, i As Long, vc As String
    vCodes = Array("18V5", "18V3", "25V3", "12V3", "10", "12", "18", "25", "33", "3", "5")
    For i = LBound(vCodes) To UBound(vCodes)
        vc = CStr(vCodes(i))
        If Left$(s, Len(vc)) = vc And Len(s) > Len(vc) Then
            Dim nextCh As String
            nextCh = Mid$(s, Len(vc) + 1, 1)
            ' Only strip if followed by Oscillator family letter (H, G, or S for SWO)
            If nextCh = "H" Or nextCh = "G" Or Mid$(s, Len(vc) + 1, 3) = "SWO" Then
                StripLeadingVoltage = Mid$(s, Len(vc) + 1)
                Exit Function
            End If
        End If
    Next i
    StripLeadingVoltage = s
End Function

Private Function StripTrailingVoltage(ByVal s As String) As String
    Dim vCodes As Variant, i As Long, vc As String
    vCodes = Array("18V5", "33", "28", "25", "18", "50", "3", "5")
    For i = LBound(vCodes) To UBound(vCodes)
        vc = CStr(vCodes(i))
        If Right$(s, Len(vc)) = vc And Len(s) > Len(vc) Then
            Dim prevCh As String
            prevCh = Mid$(s, Len(s) - Len(vc), 1)
            If InStr("STPDQC", prevCh) > 0 Then
                StripTrailingVoltage = Left$(s, Len(s) - Len(vc))
                Exit Function
            End If
        End If
    Next i
    StripTrailingVoltage = s
End Function

Private Sub SplitAlphaDigits(ByVal s As String, ByRef alphaPart As String, ByRef digitPart As String)
    Dim i As Long, ch As String
    alphaPart = ""
    digitPart = ""
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        If IsDigitChar(ch) Then
            digitPart = Mid$(s, i)
            Exit Sub
        Else
            alphaPart = alphaPart & ch
        End If
    Next i
End Sub

Private Function ExtractSSXOGroup(ByVal fullPN As String) As String
    Dim p() As String, seg As String, lastCh As String, prevCh As String
    p = Split(fullPN, "-")
    If UBound(p) >= 2 Then
        seg = p(2)
        If Len(seg) >= 2 Then
            lastCh = Right$(seg, 1)
            prevCh = Mid$(seg, Len(seg) - 1, 1)
            ' Capture any SSXO group letter (B, C, D, or legacy R/A/E/S/W) trailing the frequency digits
            If lastCh >= "A" And lastCh <= "Z" And IsDigitChar(prevCh) Then
                ExtractSSXOGroup = lastCh
            End If
        End If
    End If
End Function

Private Function IsDigitChar(ByVal ch As String) As Boolean
    IsDigitChar = (ch >= "0" And ch <= "9")
End Function

Private Function IsCrystalFilterToken(ByVal head As String) As Boolean
    If Len(head) < 5 Then Exit Function
    If Not IsDigitChar(Left$(head, 1)) Then Exit Function
    If InStr(head, "MQ") > 1 Or Right$(head, 3) = "49T" Or Right$(head, 2) = "U1" Or Right$(head, 2) = "U5" Then
        IsCrystalFilterToken = True
    End If
End Function

Private Function IsTCXOHead(ByVal head As String) As Boolean
    If Left$(head, 1) <> "M" Then Exit Function
    ' Exclude Quartz Crystals M49, ML49, MP4, MP5, MP24, MP25, MJ, MQ
    If Left$(head, 3) = "M49" Or Left$(head, 4) = "ML49" Or Left$(head, 2) = "MP" Or head = "MJ" Or head = "MQ" Then
        Exit Function
    End If
    If Left$(head, 2) = "ME" Or Left$(head, 3) = "MJF" Or Left$(head, 3) = "MQN" Or Left$(head, 3) = "MQF" Or Left$(head, 3) = "MTF" Then
        IsTCXOHead = True
    ElseIf Len(head) >= 4 And IsDigitChar(Mid$(head, 2, 1)) Then
        IsTCXOHead = True
    End If
End Function

' =============================================================================
' BUILT-IN TEST MACRO (Press F5 here & view Ctrl+G Immediate Window)
' =============================================================================
Public Sub TestMercuryParser()
    Dim samples As Variant, i As Long
    samples = Array( _
        "FXX32-25.000-18-10/10I ,X'tal, 3.2*2.5mm, SMD, 4pads ,25.000MHz, 18pF, AT-cut, Fund", _
        "FXX22-18.432-12-30/30I  , X,tal 2.5*2.0mm SMD 4pads, 18.432MHz, AT-cut Fund, 12pF", _
        "FXM49G-10.000-20  X'tal ,49US-SMD ,10.000MHZ ,AT-cut Fund", _
        "FH3H53-DT-100.000", _
        "FH18H22-DT-10.000-S", _
        "FH18HDK3261-E-25.000", _
        "FH18HDK3261-E-100.000", _
        "FH3H22-AT-4.096Y-S", _
        "FH3H22-DT-16.000-S", _
        "FH3H32-M40T-12.000/-40+105-S", _
        "FH3HM572-ET-16.000R-C1.5", _
        "FG3GPJFN578-E-150N-644.530", _
        "FMMER32T33-32.768K-5.0/-40+85", _
        "FMVM21S3-10.000-1.5/-20+70", _
        "FOOC51S3-10.000-30/-20+70", _
        "FF45MQ15B" _
    )

    Debug.Print "=== MERCURY ERP P/N PARSER TEST ==="
    For i = LBound(samples) To UBound(samples)
        Debug.Print Left$(ExtractLeadingToken(CStr(samples(i))) & Space$(32), 32) & " => " & _
                    MercuryParse(samples(i), "Both") & " | " & MercuryParse(samples(i), "SubFamily")
    Next i
End Sub
