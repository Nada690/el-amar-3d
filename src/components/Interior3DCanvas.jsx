import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useApp } from '../contexts/hooks';
import { InteriorViewer, webglOK } from '../three/viewers';

export const Interior3DCanvas = forwardRef(function Interior3DCanvas(
  {
    sel,
    initialRoom = null,
    showMarkers = true,
    timeOfDay = 'day',
    onRoom,
    style,
    className = '',
    children,
  },
  ref
) {
  const { t, lang, roomName } = useApp();
  const stageRef = useRef(null);
  const viewerRef = useRef(null);

  const onRoomRef = useRef(onRoom);
  const roomNameRef = useRef(roomName);

  useEffect(() => {
    onRoomRef.current = onRoom;
    roomNameRef.current = roomName;
  }, [onRoom, roomName]);

  const supported = webglOK();

  useImperativeHandle(
    ref,
    () => ({
      goRoom: (id) => viewerRef.current?.goRoom(id),
      goDoll: () => viewerRef.current?.goDoll(),
    }),
    []
  );

  useEffect(() => {
    if (!supported || !stageRef.current) return undefined;
    const v = new InteriorViewer(stageRef.current, {
      sel,
      showMarkers,
      getRoomLabel: (id) => roomNameRef.current(id),
      onRoom: (id) => onRoomRef.current?.(id),
    });
    viewerRef.current = v;
    v.setTimeOfDay(timeOfDay);
    let tmr = null;
    if (initialRoom) {
      v.goRoom(initialRoom);
      tmr = setTimeout(() => {
        if (!v.dead) v.goRoom(initialRoom);
      }, 320);
    }
    return () => {
      clearTimeout(tmr);
      v.dispose();
      viewerRef.current = null;
    };
    // Only mount once per instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported, showMarkers]);

  useEffect(() => {
    if (viewerRef.current && sel) {
      viewerRef.current.applySel(sel);
    }
  }, [sel]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.relabel((id) => roomNameRef.current(id));
    }
  }, [lang]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.setTimeOfDay(timeOfDay);
    }
  }, [timeOfDay]);

  return (
    <div className={`stage ${className}`.trim()} ref={stageRef} style={style}>
      {!supported && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            padding: '1.5rem',
            background: '#e9e2d2 url(/img/bella-chalet-plan.webp) center/cover',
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
