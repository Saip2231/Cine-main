import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';

const API_BASE_URL = "https://cinepulse-80ty.onrender.com";

export default function NetworkGraph() {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const simulationRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function buildGlobalGraph() {
      setLoading(true);
      try {
        // 🔥 Step 19: Fetch ALL nodes and ALL edges to replace mockData entirely!
        const [filmsRes, edgesRes] = await Promise.all([
          fetch(`${API_BASE_URL}/films`),
          fetch(`${API_BASE_URL}/films/edges?threshold=0.6`)
        ]);

        if (!filmsRes.ok || !edgesRes.ok) throw new Error("Failed to fetch graph data");

        const films = await filmsRes.json();
        const edges = await edgesRes.json();

        if (!active) return;

        // Format for D3 scale
        const nodes = films.map(f => ({ ...f, r: 6 }));
        const links = edges.map(e => ({ ...e, value: e.weight * 100 }));

        renderGraph(nodes, links);
      } catch (error) {
        console.error("Graph Error:", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    buildGlobalGraph();
    return () => { active = false; simulationRef.current?.stop(); };
  }, []);

  function renderGraph(nodes, links) {
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height]);
    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Add Pan & Zoom capabilities for the massive 1000+ node graph
    const zoom = d3.zoom()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });
    svg.call(zoom);

    // Global Force Physics
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(50))
      .force('charge', d3.forceManyBody().strength(-60)) // Repel to spread the constellation
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(10));

    simulationRef.current = simulation;

    // Draw the 1,027 Edges
    const link = g.append('g').attr('class', 'links')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#E5E7EB')
      .attr('stroke-width', d => d.value > 85 ? 1.5 : 0.5)
      .attr('stroke-opacity', d => d.value > 85 ? 0.6 : 0.2);

    // Draw the Nodes
    const node = g.append('g').attr('class', 'nodes')
      .selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', d => d.r)
      .attr('fill', '#1A1A1A')
      .attr('stroke', '#D4AF37')
      .attr('stroke-width', 1.5)
      .style('cursor', 'pointer');

    // Lightning-fast Hover Tooltips
    const tooltip = d3.select(tooltipRef.current);

    node.on('mouseenter', (event, d) => {
      gsap.to(event.currentTarget, { scale: 2, duration: 0.3, ease: 'back.out(2)' });
      tooltip.style('opacity', 1)
        .html(`
                <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
                  <img src="${d.poster}" style="width:120px; border-radius:4px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
                  <strong style="font-family:'Space Grotesk', sans-serif; font-size:12px; color:#1A1A1A; text-align:center;">${d.title}</strong>
                </div>
             `)
        .style('left', (event.clientX + 15) + 'px')
        .style('top', (event.clientY + 15) + 'px');
    })
      .on('mousemove', (event) => {
        tooltip.style('left', (event.clientX + 15) + 'px')
          .style('top', (event.clientY + 15) + 'px');
      })
      .on('mouseleave', (event) => {
        gsap.to(event.currentTarget, { scale: 1, duration: 0.3 });
        tooltip.style('opacity', 0);
      });

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);
      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);
    });
  }

  return (
    <div ref={containerRef} className="absolute inset-0 bg-background overflow-hidden -z-10 pt-20">
      {loading && (
        <div className="absolute inset-x-0 top-1/2 flex flex-col items-center justify-center -translate-y-1/2">
          <div className="w-12 h-12 rounded-full border border-border border-t-[#D4AF37] animate-spin mb-4" />
          <div className="text-text-muted font-display text-[10px] tracking-[0.2em] uppercase">
            Mapping Global Constellation
          </div>
        </div>
      )}
      <svg ref={svgRef} className="w-full h-full cursor-move" />
      <div
        ref={tooltipRef}
        className="fixed pointer-events-none opacity-0 bg-white/90 p-3 rounded-lg shadow-xl backdrop-blur-sm border border-gray-100 z-50 transition-opacity duration-150"
        style={{ transform: 'translate(0, -50%)' }}
      ></div>
    </div>
  );
}