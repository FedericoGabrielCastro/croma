import '../src/index.ts';

const desk = document.getElementById('desk')!;

document.addEventListener('cr-add-point', () => {
  createPoint();
});

// Connection system variables
let connectionMode = false;
let selectedPoint: HTMLElement | null = null;
let connections: Array<{from: string, to: string}> = [];
let tempLine: SVGLineElement | null = null;
let pointsHidden = false;
let gridVisible = false;

// Get current line color based on theme
function getLineColor(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--cr-line-color').trim();
}

// Create new point
function createPoint() {
  if (pointsHidden) return;
  
  const point = document.createElement('div');
  const pointId = Date.now().toString();
  point.setAttribute('data-point-id', pointId);
  point.className = 'point';
  point.style.cssText = `
    position: absolute;
    left: ${Math.round(80 + Math.random()*180)}px;
    top: ${Math.round(80 + Math.random()*120)}px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: white;
    border: none;
    cursor: pointer;
    z-index: 10;
    transition: all 0.2s ease;
  `;
  
  makePointDraggable(point);
  
  point.addEventListener('click', (e) => {
    e.stopPropagation();
    handlePointClick(point);
  });
  
  desk.appendChild(point);
}

// Handle point click for connections
function handlePointClick(point: HTMLElement) {
  if (!connectionMode) {
    connectionMode = true;
    selectedPoint = point;
    
    point.style.background = '#ff6b6b';
    point.style.transform = 'scale(1.5)';
    
    document.body.style.cursor = 'crosshair';
    startTempLine(point);
    
  } else if (selectedPoint && point !== selectedPoint) {
    completeConnection(point);
    
  } else {
    cancelConnection();
  }
}

// Start temporary line that follows cursor
function startTempLine(fromPoint: HTMLElement) {
  const svg = getOrCreateSVG();
  const fromRect = fromPoint.getBoundingClientRect();
  const fromCenter = {
    x: fromRect.left + fromRect.width / 2,
    y: fromRect.top + fromRect.height / 2
  };
  
  tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  tempLine.setAttribute('x1', fromCenter.x.toString());
  tempLine.setAttribute('y1', fromCenter.y.toString());
  tempLine.setAttribute('x2', fromCenter.x.toString());
  tempLine.setAttribute('y2', fromCenter.y.toString());
  tempLine.setAttribute('stroke', '#ff6b6b');
  tempLine.setAttribute('stroke-width', '2');
  tempLine.setAttribute('stroke-dasharray', '5,5');
  
  svg.appendChild(tempLine);
  document.addEventListener('mousemove', updateTempLine);
}

// Update temporary line to follow cursor
function updateTempLine(e: MouseEvent) {
  if (!tempLine) return;
  
  tempLine.setAttribute('x2', e.clientX.toString());
  tempLine.setAttribute('y2', e.clientY.toString());
}

// Complete connection between two points
function completeConnection(toPoint: HTMLElement) {
  if (!selectedPoint) return;
  
  const fromId = selectedPoint.getAttribute('data-point-id');
  const toId = toPoint.getAttribute('data-point-id');
  
  if (fromId && toId && fromId !== toId) {
    const existingConnectionIndex = connections.findIndex(conn => 
      (conn.from === fromId && conn.to === toId) || 
      (conn.from === toId && conn.to === fromId)
    );
    
    if (existingConnectionIndex !== -1) {
      // Connection exists, remove it
      connections.splice(existingConnectionIndex, 1);
      
      selectedPoint.style.background = '#ff4444';
      toPoint.style.background = '#ff4444';
      
      setTimeout(() => {
        selectedPoint.style.background = 'white';
        toPoint.style.background = 'white';
      }, 200);
      
      localStorage.setItem('cromatab-connections', JSON.stringify(connections));
      updateAllConnections();
    } else {
      // No existing connection, create new one
      connections.push({
        from: fromId,
        to: toId
      });
      
      selectedPoint.style.background = '#44ff44';
      toPoint.style.background = '#44ff44';
      
      setTimeout(() => {
        selectedPoint.style.background = 'white';
        toPoint.style.background = 'white';
      }, 200);
      
      localStorage.setItem('cromatab-connections', JSON.stringify(connections));
      drawConnection(selectedPoint, toPoint);
    }
  }
  
  cancelConnection();
}

// Cancel connection mode
function cancelConnection() {
  connectionMode = false;
  
  if (selectedPoint) {
    selectedPoint.style.background = 'white';
    selectedPoint.style.transform = 'scale(1)';
    selectedPoint = null;
  }
  
  if (tempLine) {
    tempLine.remove();
    tempLine = null;
  }
  
  document.removeEventListener('mousemove', updateTempLine);
  document.body.style.cursor = 'default';
}

// Draw permanent connection line
function drawConnection(fromPoint: HTMLElement, toPoint: HTMLElement) {
  const svg = getOrCreateSVG();
  const fromRect = fromPoint.getBoundingClientRect();
  const toRect = toPoint.getBoundingClientRect();
  
  const fromCenter = {
    x: fromRect.left + fromRect.width / 2,
    y: fromRect.top + fromRect.height / 2
  };
  
  const toCenter = {
    x: toRect.left + toRect.width / 2,
    y: toRect.top + toRect.height / 2
  };
  
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', fromCenter.x.toString());
  line.setAttribute('y1', fromCenter.y.toString());
  line.setAttribute('x2', toCenter.x.toString());
  line.setAttribute('y2', toCenter.y.toString());
  line.setAttribute('stroke', getLineColor());
  line.setAttribute('stroke-width', '2');
  
  svg.appendChild(line);
}

// Get or create SVG container
function getOrCreateSVG(): SVGSVGElement {
  let svg = document.getElementById('connections-svg') as SVGSVGElement;
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'connections-svg';
    svg.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
      pointer-events: none; z-index: 5;
    `;
    document.body.appendChild(svg);
  }
  return svg;
}

// Create grid overlay
function createGrid() {
  const existingGrid = document.getElementById('grid-overlay');
  if (existingGrid) {
    existingGrid.remove();
  }
  
  const gridSize = 20;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'grid-overlay';
  svg.style.cssText = `
    position: fixed; 
    top: 0; 
    left: 0; 
    width: 100%; 
    height: 100%; 
    pointer-events: none; 
    z-index: 1;
    opacity: 0.3;
  `;
  
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
  pattern.setAttribute('id', 'grid-pattern');
  pattern.setAttribute('width', gridSize.toString());
  pattern.setAttribute('height', gridSize.toString());
  pattern.setAttribute('patternUnits', 'userSpaceOnUse');
  
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M ${gridSize} 0 L 0 0 0 ${gridSize}`);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'var(--cr-on-surface)');
  path.setAttribute('stroke-width', '0.5');
  path.setAttribute('stroke-dasharray', '2,2');
  
  pattern.appendChild(path);
  defs.appendChild(pattern);
  svg.appendChild(defs);
  
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect.setAttribute('width', '100%');
  rect.setAttribute('height', '100%');
  rect.setAttribute('fill', 'url(#grid-pattern)');
  
  svg.appendChild(rect);
  document.body.appendChild(svg);
}

// Toggle grid visibility
function toggleGrid() {
  gridVisible = !gridVisible;
  
  if (gridVisible) {
    createGrid();
  } else {
    const grid = document.getElementById('grid-overlay');
    if (grid) {
      grid.remove();
    }
  }
  
  updateGridButtonAppearance();
}

// Update grid button appearance
function updateGridButtonAppearance() {
  const gridButton = document.getElementById('toggle-grid-btn');
  if (gridButton) {
    if (gridVisible) {
      gridButton.style.background = 'var(--cr-primary)';
      gridButton.style.color = 'var(--cr-on-primary)';
      gridButton.style.borderColor = 'transparent';
      gridButton.textContent = 'Hide Grid';
    } else {
      gridButton.style.background = 'transparent';
      gridButton.style.color = 'var(--cr-on-surface)';
      gridButton.style.borderColor = 'var(--cr-border)';
      gridButton.textContent = 'Show Grid';
    }
  }
}

// Make point draggable
function makePointDraggable(point: HTMLElement) {
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let pointX = 0;
  let pointY = 0;
  
  point.addEventListener('pointerdown', (e) => {
    if (connectionMode) return;
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    
    const rect = point.getBoundingClientRect();
    pointX = rect.left;
    pointY = rect.top;
    
    point.setPointerCapture(e.pointerId);
    point.style.cursor = 'grabbing';
    point.style.zIndex = '1000';
    
    e.stopPropagation();
  });
  
  point.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;
    
    let newX = Math.max(0, pointX + deltaX);
    let newY = Math.max(0, pointY + deltaY);
    
    if (gridVisible) {
      const gridSize = 20;
      newX = Math.round(newX / gridSize) * gridSize;
      newY = Math.round(newY / gridSize) * gridSize;
    }
    
    point.style.left = newX + 'px';
    point.style.top = newY + 'px';
    
    updateAllConnections();
  });
  
  point.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    
    isDragging = false;
    point.releasePointerCapture(e.pointerId);
    point.style.cursor = 'pointer';
    point.style.zIndex = '10';
  });
}

// Update all connection lines when points move
function updateAllConnections() {
  const svg = document.getElementById('connections-svg');
  if (!svg) return;
  
  const lines = svg.querySelectorAll('line:not([stroke="#ff6b6b"])');
  lines.forEach(line => line.remove());
  
  connections.forEach(conn => {
    const fromPoint = desk.querySelector(`[data-point-id="${conn.from}"]`) as HTMLElement;
    const toPoint = desk.querySelector(`[data-point-id="${conn.to}"]`) as HTMLElement;
    
    if (fromPoint && toPoint) {
      drawConnection(fromPoint, toPoint);
    }
  });
}

// Hide/show all points
function togglePointsVisibility() {
  pointsHidden = !pointsHidden;
  
  const points = desk.querySelectorAll('.point');
  points.forEach(point => {
    (point as HTMLElement).style.display = pointsHidden ? 'none' : 'block';
  });
  
  updateDockButtonVisibility();
  updateToggleButtonAppearance();
  
  if (pointsHidden && connectionMode) {
    cancelConnection();
  }
}

// Update dock button visibility
function updateDockButtonVisibility() {
  const dockButton = document.querySelector('cr-dock button');
  if (dockButton) {
    (dockButton as HTMLElement).style.display = pointsHidden ? 'none' : 'inline-block';
  }
}

// Update toggle button appearance
function updateToggleButtonAppearance() {
  const toggleButton = document.getElementById('toggle-points-btn');
  if (toggleButton) {
    if (pointsHidden) {
      toggleButton.style.background = 'var(--cr-primary)';
      toggleButton.style.color = 'var(--cr-on-primary)';
      toggleButton.style.borderColor = 'transparent';
      toggleButton.textContent = 'Show Points';
    } else {
      toggleButton.style.background = 'transparent';
      toggleButton.style.color = 'var(--cr-on-surface)';
      toggleButton.style.borderColor = 'var(--cr-border)';
      toggleButton.textContent = 'Hide Points';
    }
  }
}

// Update lines when theme changes
function updateLinesForTheme() {
  updateAllConnections();
  if (gridVisible) {
    createGrid(); // Recreate grid with new theme colors
  }
}

// Load connections on startup
function loadConnections() {
  const saved = localStorage.getItem('cromatab-connections');
  if (saved) {
    connections = JSON.parse(saved);
  }
}

// Global functions
(window as any).toggleGrid = function() {
  toggleGrid();
};

(window as any).togglePointsVisibility = function() {
  togglePointsVisibility();
};

(window as any).restoreAllWindows = function() {
  Array.from(desk.querySelectorAll('cr-window')).forEach(w => {
    (w as HTMLElement).style.display = '';
  });
};

// Initialize
loadConnections();

setTimeout(() => {
  updateToggleButtonAppearance();
  updateDockButtonVisibility();
  updateGridButtonAppearance();
}, 100);

setTimeout(() => {
  if (connections.length > 0) {
    updateAllConnections();
  }
}, 500);

// Listen for theme changes
document.addEventListener('cr-theme', () => {
  setTimeout(updateLinesForTheme, 50);
});

// Event listeners
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && connectionMode) {
    cancelConnection();
  }
});

document.addEventListener('click', (e) => {
  if (connectionMode && !(e.target as Element).closest('.point')) {
    cancelConnection();
  }
});

document.addEventListener('dblclick', () => {
  (window as any).restoreAllWindows();
});