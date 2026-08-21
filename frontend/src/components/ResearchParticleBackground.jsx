import React, { useEffect, useRef } from 'react';

/**
 * ResearchParticleBackground
 * A high-performance, academic research-themed Canvas particle system.
 * Renders document glyphs, citation links, AI nodes, knowledge tokens,
 * and subtle research pulses with depth parallax and smooth network connections.
 */
export const ResearchParticleBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = 0;
    let height = 0;
    let particles = [];
    let mouse = { x: null, y: null, targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
    
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ACADEMIC_TAGS = [
      'arXiv:2403.0182',
      'IEEE Trans.',
      'Ref [14]',
      'NeurIPS',
      'FAISS:Cosine',
      'h-index: 38',
      'doi:10.1145',
      'RAG Grounding',
      'BLEU 28.4',
      'Nature Mach.',
      'ICLR 2025'
    ];

    const CITATION_SYMBOLS = ['[ref]', '§', 'doi', '[1]', '∑', 'λ', '✦', 'π', '[cite]'];

    // Resize handler with devicePixelRatio support for crisp rendering
    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);
      initParticles();
    };

    // Calculate particle count according to screen size
    const getParticleCount = () => {
      if (width < 640) return 18;       // Mobile
      if (width < 1024) return 32;      // Tablet
      return 52;                        // Desktop
    };

    // Initialize particle objects
    const initParticles = () => {
      const count = getParticleCount();
      particles = [];

      for (let i = 0; i < count; i++) {
        const depth = 0.35 + Math.random() * 0.65; // 0.35 (far) to 1.0 (close)
        const types = ['node', 'node', 'paper', 'citation', 'sparkle'];
        if (i % 8 === 0) types.push('badge');
        const type = types[Math.floor(Math.random() * types.length)];

        const speedMult = prefersReducedMotion ? 0.05 : 1.0;
        const vx = (Math.random() - 0.5) * 0.45 * depth * speedMult;
        const vy = (Math.random() - 0.5) * 0.45 * depth * speedMult;

        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.abs(vx) < 0.05 ? (Math.random() > 0.5 ? 0.1 : -0.1) * depth * speedMult : vx,
          vy: Math.abs(vy) < 0.05 ? (Math.random() > 0.5 ? 0.1 : -0.1) * depth * speedMult : vy,
          radius: (1.5 + Math.random() * 2.2) * depth,
          baseRadius: (1.5 + Math.random() * 2.2) * depth,
          depth,
          type,
          label: type === 'badge' ? ACADEMIC_TAGS[Math.floor(Math.random() * ACADEMIC_TAGS.length)] : null,
          symbol: type === 'citation' ? CITATION_SYMBOLS[Math.floor(Math.random() * CITATION_SYMBOLS.length)] : null,
          baseOpacity: 0.18 + Math.random() * 0.25 * depth,
          pulsePhase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.02 + Math.random() * 0.03,
          paperWidth: (10 + Math.random() * 5) * depth,
          paperHeight: (14 + Math.random() * 6) * depth,
          rotation: (Math.random() - 0.5) * 0.4,
          rotSpeed: (Math.random() - 0.5) * 0.005 * speedMult,
        });
      }
    };

    // Draw a single academic paper / document particle
    const drawPaper = (p, alpha) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      const w = p.paperWidth;
      const h = p.paperHeight;
      const fold = 3 * p.depth;

      // Paper body path with folded top-right corner
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2 - fold, -h / 2);
      ctx.lineTo(w / 2, -h / 2 + fold);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();

      // Paper background fill
      ctx.fillStyle = `rgba(99, 102, 241, ${alpha * 0.15})`;
      ctx.fill();

      // Paper outline
      ctx.strokeStyle = `rgba(165, 180, 252, ${alpha * 0.8})`;
      ctx.lineWidth = 0.8 * p.depth;
      ctx.stroke();

      // Folded corner triangle
      ctx.beginPath();
      ctx.moveTo(w / 2 - fold, -h / 2);
      ctx.lineTo(w / 2, -h / 2 + fold);
      ctx.lineTo(w / 2 - fold, -h / 2 + fold);
      ctx.closePath();
      ctx.fillStyle = `rgba(129, 140, 248, ${alpha * 0.4})`;
      ctx.fill();
      ctx.stroke();

      // Mini text lines inside paper
      ctx.strokeStyle = `rgba(224, 231, 255, ${alpha * 0.5})`;
      ctx.lineWidth = 0.6 * p.depth;
      const lineSpacing = h * 0.22;
      for (let l = 1; l <= 3; l++) {
        const lineY = -h / 2 + fold + l * lineSpacing;
        if (lineY < h / 2 - 2) {
          ctx.beginPath();
          ctx.moveTo(-w / 2 + 2, lineY);
          ctx.lineTo(w / 2 - (l === 3 ? 4 : 2), lineY);
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    // Draw citation symbol or glyph
    const drawCitation = (p, alpha) => {
      ctx.save();
      ctx.font = `${Math.max(9, Math.round(10 * p.depth))}px 'SF Pro Text', -apple-system, sans-serif`;
      ctx.fillStyle = `rgba(147, 197, 253, ${alpha * 0.9})`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.symbol || '[§]', p.x, p.y);
      ctx.restore();
    };

    // Draw subtle academic metadata badge
    const drawBadge = (p, alpha) => {
      ctx.save();
      const fontSize = Math.max(8, Math.round(9 * p.depth));
      ctx.font = `${fontSize}px 'Inter', monospace, sans-serif`;
      const text = p.label || 'arXiv';
      const metrics = ctx.measureText(text);
      const paddingX = 5 * p.depth;
      const badgeW = metrics.width + paddingX * 2;
      const badgeH = (fontSize + 6) * p.depth;

      // Rounded rect pill
      ctx.beginPath();
      ctx.roundRect(p.x - badgeW / 2, p.y - badgeH / 2, badgeW, badgeH, 4 * p.depth);
      ctx.fillStyle = `rgba(30, 41, 59, ${alpha * 0.6})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(99, 102, 241, ${alpha * 0.5})`;
      ctx.lineWidth = 0.75 * p.depth;
      ctx.stroke();

      ctx.fillStyle = `rgba(224, 231, 255, ${alpha * 0.85})`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, p.x, p.y);
      ctx.restore();
    };

    // Draw 4-point AI intelligence sparkle
    const drawSparkle = (p, alpha) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      const s = (p.radius * 2.2);

      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.closePath();

      ctx.fillStyle = `rgba(244, 244, 245, ${alpha * 0.95})`;
      ctx.fill();
      ctx.restore();
    };

    // Draw standard circular AI/data node
    const drawNode = (p, alpha) => {
      ctx.save();
      // Outer subtle halo
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(99, 102, 241, ${alpha * 0.12})`;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(199, 210, 254, ${alpha * 0.85})`;
      ctx.fill();
      ctx.restore();
    };

    // Mouse move listener for smooth ambient parallax
    const handleMouseMove = (e) => {
      if (prefersReducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      mouse.targetX = (e.clientX - rect.left - width / 2) * 0.04;
      mouse.targetY = (e.clientY - rect.top - height / 2) * 0.04;
    };

    const handleMouseLeave = () => {
      mouse.targetX = 0;
      mouse.targetY = 0;
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    resizeCanvas();

    // Main animation loop
    let lastTime = performance.now();

    const render = (time) => {
      const delta = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Clear canvas with transparent clear
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse parallax damping
      mouse.currentX += (mouse.targetX - mouse.currentX) * 0.05;
      mouse.currentY += (mouse.targetY - mouse.currentY) * 0.05;

      const connectionDistance = width < 640 ? 85 : 135;

      // 1. Update and draw connection lines between nearby academic nodes
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];

          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < connectionDistance) {
            const avgDepth = (p1.depth + p2.depth) / 2;
            const distFactor = 1 - dist / connectionDistance;
            const lineAlpha = distFactor * 0.22 * avgDepth;

            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(129, 140, 248, ${lineAlpha})`;
            ctx.lineWidth = 0.7 * avgDepth;
            ctx.stroke();

            // Occasional citation flow signal packet between connected nodes
            if (dist < connectionDistance * 0.7 && (i + j) % 5 === 0) {
              const packetPos = (Math.sin(time * 0.0015 + i * 2) + 1) / 2;
              const px = p1.x + (p2.x - p1.x) * packetPos;
              const py = p1.y + (p2.y - p1.y) * packetPos;

              ctx.beginPath();
              ctx.arc(px, py, 1.2 * avgDepth, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(224, 231, 255, ${distFactor * 0.45 * avgDepth})`;
              ctx.fill();
            }
          }
        }
      }

      // 2. Update and draw individual particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Move position
        p.x += p.vx + (mouse.currentX * p.depth * 0.08);
        p.y += p.vy + (mouse.currentY * p.depth * 0.08);
        p.rotation += p.rotSpeed;
        p.pulsePhase += p.pulseSpeed;

        // Wrap around screen boundaries with margin
        const margin = 50;
        if (p.x < -margin) p.x = width + margin;
        if (p.x > width + margin) p.x = -margin;
        if (p.y < -margin) p.y = height + margin;
        if (p.y > height + margin) p.y = -margin;

        // Calculate opacity with gentle breathing pulse
        const pulse = Math.sin(p.pulsePhase) * 0.15;
        const currentAlpha = Math.max(0.08, Math.min(0.55, p.baseOpacity + pulse));

        // Render particle according to type
        switch (p.type) {
          case 'paper':
            drawPaper(p, currentAlpha);
            break;
          case 'citation':
            drawCitation(p, currentAlpha);
            break;
          case 'badge':
            drawBadge(p, currentAlpha);
            break;
          case 'sparkle':
            drawSparkle(p, currentAlpha);
            break;
          case 'node':
          default:
            drawNode(p, currentAlpha);
            break;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Dynamic Ambient Research Glow Gradients */}
      <div 
        className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-[120px] pointer-events-none"
        aria-hidden="true" 
      />
      <div 
        className="absolute -bottom-32 -right-32 w-96 h-96 bg-sky-600/10 rounded-full blur-[120px] pointer-events-none"
        aria-hidden="true" 
      />
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[400px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none"
        aria-hidden="true" 
      />

      {/* Interactive Academic Particle Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      />
    </div>
  );
};

export default ResearchParticleBackground;
