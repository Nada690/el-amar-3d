import { useMemo } from 'react';
import { useApp } from '../contexts/hooks';
import { planPlots, statusOf } from '../data/property';

export function MasterPlanSvg({ mode = 'type', selectedId = null, onSelectPlot, viewBox }) {
  const { t } = useApp();
  const plots = useMemo(() => planPlots(), []);

  const col = { villa: '#e6d6b4', chalet: '#dcc79c' };
  const stCol = { av: '#7cc19f', rs: '#e7b86a', sd: '#d98e7e' };
  const road = '#8e949c';

  return (
    <svg viewBox={viewBox || '0 0 500 1280'} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bella Mera master plan">
      <defs>
        <linearGradient id="mp-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7cc3cf" />
          <stop offset="1" stopColor="#b9e0e3" />
        </linearGradient>
        <pattern id="mp-park" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#9aa0a8" />
          <path d="M0 0v10" stroke="#fff" strokeWidth="1.4" />
        </pattern>
      </defs>

      <rect width="500" height="1280" fill="#ecf1e1" />
      <rect width="500" height="34" fill="url(#mp-sea)" />
      <rect y="34" width="500" height="62" fill="#f1e5c8" />
      <text
        x="250"
        y="22"
        textAnchor="middle"
        fontSize="11"
        fill="#2f6f7a"
        fontWeight="600"
        letterSpacing="3"
      >
        {t('mp_beach').toUpperCase()}
      </text>

      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={34 + i * 38}
          cy={58 + (i % 2) * 14}
          r="5"
          fill={i % 2 ? '#d96b5a' : '#fff'}
          stroke="#c9b68b"
        />
      ))}

      <g fill="none" stroke={road} strokeLinecap="round" strokeLinejoin="round" strokeWidth="16">
        <path d="M42 104V1190H458V104M42 258H458M42 758H458M250 258V1190M250 1190V1244" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray="6 7" opacity=".7">
        <path d="M42 104V1190H458V104M42 258H458M42 758H458M250 258V1190" />
      </g>

      <g fill="#9ed6de" stroke="#58aeb9" strokeWidth="2">
        <path d="M158 336Q138 420 156 510Q174 600 156 738L196 738Q214 600 196 510Q178 420 196 336Z" />
        <path
          d="M304 336Q284 420 302 510Q320 600 302 738L342 738Q360 600 342 510Q324 420 342 336Z"
          transform="translate(-4 0)"
        />
        <ellipse cx="250" cy="836" rx="64" ry="14" />
        <ellipse cx="146" cy="986" rx="22" ry="62" />
        <ellipse cx="354" cy="986" rx="22" ry="62" />
        <ellipse cx="250" cy="1117" rx="160" ry="14" />
      </g>

      <rect x="40" y="1212" width="64" height="48" rx="6" fill="#efb5c0" />
      <text x="72" y="1240" textAnchor="middle" fontSize="8" fill="#6b2d3b">
        {t('mp_club')}
      </text>

      <rect x="114" y="1216" width="86" height="40" rx="6" fill="#a7cf9a" />
      <text x="157" y="1240" textAnchor="middle" fontSize="8" fill="#2f5a25">
        {t('mp_shops')}
      </text>

      <rect x="214" y="1204" width="130" height="58" rx="6" fill="url(#mp-park)" />
      <text
        x="279"
        y="1237"
        textAnchor="middle"
        fontSize="9"
        fill="#fff"
        fontWeight="700"
        style={{ paintOrder: 'stroke' }}
        stroke="#6c727a"
        strokeWidth="3"
      >
        {t('mp_park')}
      </text>

      {plots.map((p) => {
        const st = statusOf('BM-' + p.id);
        const fill = mode === 'av' ? stCol[st] : col[p.type];
        const isSel = p.id === selectedId;
        return (
          <g
            key={p.id}
            className={`plot ${isSel ? 'sel' : ''}`}
            data-id={p.id}
            onClick={onSelectPlot ? () => onSelectPlot(p.id) : undefined}
          >
            <rect
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              rx="4"
              fill={fill}
              stroke={isSel ? '#c4a15e' : '#a8946a'}
              strokeWidth={isSel ? 3 : 1}
            />
            {p.type === 'villa' && (
              <rect
                x={p.x + 3}
                y={p.y + p.h - 12}
                width={p.w - 6}
                height="8"
                rx="2"
                fill="#8ed2dc"
                opacity=".9"
              />
            )}
            <text
              x={p.x + p.w / 2}
              y={p.y + p.h / 2 + (p.type === 'villa' ? -2 : 3)}
              textAnchor="middle"
              fontSize={p.w < 30 ? 7.5 : 9}
              fontWeight="600"
              fill="#4a3a1c"
            >
              {p.id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
