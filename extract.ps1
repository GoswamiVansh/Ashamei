$word = New-Object -ComObject Word.Application
$word.Visible = $false
$doc = $word.Documents.Open('c:\Users\Vansh\Desktop\Ashamei\Ashamei Foundation_Activities.docx')
$text = $doc.Content.Text
$text | Out-File -FilePath 'c:\Users\Vansh\Desktop\Ashamei\ashamei_content.txt' -Encoding UTF8
$doc.Close([ref]$false)
$word.Quit()
