Add-Type -AssemblyName System.Drawing
$iconRoot = Join-Path $PSScriptRoot '..\dist\icons'
foreach ($size in @(180,192,512)) {
  $bitmap = New-Object System.Drawing.Bitmap($size,$size)
  $graphic = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphic.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphic.Clear([System.Drawing.ColorTranslator]::FromHtml('#142c2b'))
  $graphic.ScaleTransform(($size / 64.0),($size / 64.0))
  $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#79e7c5'),3.5)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $graphic.DrawRectangle($pen,18,16,28,36)
  $graphic.DrawLine($pen,25,10,25,22)
  $graphic.DrawLine($pen,39,10,39,22)
  $graphic.DrawLines($pen,[System.Drawing.PointF[]]@([System.Drawing.PointF]::new(25,35),[System.Drawing.PointF]::new(31,41),[System.Drawing.PointF]::new(41,27)))
  $name = if ($size -eq 180) { 'apple-touch-icon.png' } else { "icon-$size.png" }
  $bitmap.Save((Join-Path $iconRoot $name),[System.Drawing.Imaging.ImageFormat]::Png)
  $pen.Dispose()
  $graphic.Dispose()
  $bitmap.Dispose()
}
