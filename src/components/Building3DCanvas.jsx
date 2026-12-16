import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useApp } from '../contexts/hooks';
import { PROJECTS } from '../data/property';
import { BuildingViewer, webglOK } from '../three/viewers';

export const Building3DCanvas = forwardRef(function Building3DCanvas(
  {
    project,
    bldg,
    units,
    focusId = null,
    avail = false,
    cut = null,
    explode = 0,
    timeOfDay = 'day',
    onSelect,
    showTooltip = true,
    style,
    className = '',
    children,
  },
  ref
) {
  const { t, nf } = useApp();
  const stageRef = useRef(null);
  const tipRef = useRef(null);
  const viewerRef = useRef(null);

  const onSelectRef = useRef(onSelect);
  const formatTipRef = useRef((u) => `${u.id} · ${nf(u.area)} ${t('sqm')} · ${t('st_' + u.status)}`);

  useEffect(() => {
    onSelectRef.current = onSelect;
    formatTipRef.current = (u) => `${u.id} · ${nf(u.area)} ${t('sqm')} · ${t('st_' + u.status)}`;
  }, [onSelect, nf, t]);

  const supported = webglOK();

  useImperativeHandle(
    ref,
    () => ({
      setView: (preset) => viewerRef.current?.view(preset),
      selectUnit: (id) => viewerRef.current?.select(id, false),
    }),
    []
  );

  useEffect(() => {
    if (!supported || !stageRef.current) return undefined;
    const v = new BuildingViewer(stageRef.current, {
      project,
      units,
      focusId,
      tip: showTooltip ? tipRef.current : null,
      formatTip: (u) => formatTipRef.current(u),
      onSelect: (u) => onSelectRef.current?.(u),
    });
    viewerRef.current = v;
    v.setAvail(avail);
    v.setCut(cut);
    v.setExplode(explode);
    v.setTimeOfDay(timeOfDay);
    return () => {
      v.dispose();
      viewerRef.current = null;
    };
    // Rebuild scene when project, bldg, or focusId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported, project, bldg, focusId, showTooltip]);

  useEffect(() => {
    viewerRef.current?.setAvail(avail);
  }, [avail]);

  useEffect(() => {
    viewerRef.current?.setCut(cut);
  }, [cut]);

  useEffect(() => {
    viewerRef.current?.setExplode(explode);
  }, [explode]);

  useEffect(() => {
    viewerRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  const fallbackImg = PROJECTS[project]?.img || '/img/shores-site1.webp';

  return (
    <div className={`stage ${className}`.trim()} ref={stageRef} style={style}>
      {showTooltip && <div className="tip" ref={tipRef} style={{ display: 'none' }} />}
      {!supported && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            padding: '1.5rem',
            background: `#e9e2d2 url(${fallbackImg}) center/cover`,
          }}
        >
          <div className="glass" style={{ padding: '1rem 1.2rem', maxWidth: '22rem', fontSize: '.9rem' }}>
            {t('nowebgl')}
          </div>
        </div>
      )}
      {children}
    </div>
  );
});
