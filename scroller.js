function drawScroller(ctx, W, H, time) {
  const text = '    HELLO FROM QWEN 3.5 RUNNING LOCALLY VIA OLLAMA + CLAUDE CODE    ';
  const waveAmplitude = 20;

  ctx.save();
  ctx.font = 'bold 28px monospace';

  const charW = ctx.measureText('A').width;
  const totalW = text.length * charW;
  const scrollOffset = (time * 120) % totalW;

  const gradient = ctx.createLinearGradient(0, H - 60, 0, H - 10);
  gradient.addColorStop(0, '#FF00FF');
  gradient.addColorStop(0.5, '#FFFFFF');
  gradient.addColorStop(1, '#00FFFF');
  ctx.fillStyle = gradient;
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#FF00FF';

  for (let i = 0; i < text.length; i++) {
    let charX = (W + charW * i - scrollOffset) % totalW - charW;
    // Wrap: if it goes negative, add totalW
    if (charX < -charW) charX += totalW;
    if (charX > W + charW) continue;

    const verticalOffset = Math.sin(i * 0.4 + time * 4) * waveAmplitude;
    ctx.fillText(text[i], charX, H - 30 + verticalOffset);
  }

  ctx.restore();
}
