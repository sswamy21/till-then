import React from 'react';
import { Platform, View } from 'react-native';
import { SurfacePalette } from '../theme/palettes';

interface Props {
  value: Date;
  isAllDay: boolean;
  palette: SurfacePalette;
  onChange: (nextDate: Date) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateInputValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toTimeInputValue(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function WebDateInput({ value, isAllDay, palette, onChange }: Props) {
  if (Platform.OS !== 'web') return null;

  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    fontSize: 16,
    fontWeight: 600,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: palette.text,
    backgroundColor: palette.surfaceMuted,
    border: `1px solid ${palette.border}`,
    borderRadius: 12,
    padding: '12px 14px',
    outline: 'none',
    colorScheme: palette.isDark ? 'dark' : 'light',
    WebkitAppearance: 'none',
  };

  return (
    <View style={{ padding: 14, gap: 10 }}>
      <input
        type="date"
        value={toDateInputValue(value)}
        aria-label="Event date"
        style={inputStyle}
        onChange={(e) => {
          const val = e.target.value;
          if (!val) return;
          const [y, m, d] = val.split('-').map(Number);
          if (!y || !m || !d) return;
          const next = new Date(value);
          next.setFullYear(y, m - 1, d);
          onChange(next);
        }}
      />
      {!isAllDay ? (
        <input
          type="time"
          value={toTimeInputValue(value)}
          aria-label="Event time"
          style={inputStyle}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) return;
            const [hh, mm] = val.split(':').map(Number);
            if (Number.isNaN(hh) || Number.isNaN(mm)) return;
            const next = new Date(value);
            next.setHours(hh, mm, 0, 0);
            onChange(next);
          }}
        />
      ) : null}
    </View>
  );
}
