'use client';

import { useEffect, useRef } from 'react';
import flatpickr from 'flatpickr';

interface DatePickerProps {
    value: string;
    onChange: (date: string) => void;
    placeholder?: string;
    minDate?: string;
    maxDate?: string;
    required?: boolean;
    className?: string;
    style?: React.CSSProperties;
    mode?: 'single' | 'multiple' | 'range';
}

export default function DatePicker({ 
    value, 
    onChange, 
    placeholder = 'Select date...', 
    minDate, 
    maxDate, 
    required, 
    className,
    style,
    mode = 'single'
}: DatePickerProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const fpRef = useRef<any>(null);

    useEffect(() => {
        if (inputRef.current) {
            fpRef.current = flatpickr(inputRef.current, {
                mode: mode,
                dateFormat: 'Y-m-d',
                altInput: true,
                altFormat: mode === 'range' ? 'd/m/Y' : 'd/m/Y',
                allowInput: true,
                minDate: minDate,
                maxDate: maxDate,
                onChange: (selectedDates, dateStr) => {
                    onChange(dateStr);
                },
            });
        }

        return () => {
            if (fpRef.current) {
                fpRef.current.destroy();
            }
        };
    }, [minDate, maxDate]);

    useEffect(() => {
        if (fpRef.current && value !== fpRef.current.input.value) {
            fpRef.current.setDate(value || '', false);
        }
    }, [value]);

    return (
        <div className="datepicker-wrapper" style={{ width: '100%' }}>
            <input
                ref={inputRef}
                type="text"
                required={required}
                placeholder={placeholder}
                className={className}
                style={{ ...style, width: '100%' }}
                defaultValue={value}
            />
            <style jsx global>{`
                .datepicker-wrapper input {
                    transition: all var(--transition-fast);
                }
                .datepicker-wrapper input:focus {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px var(--primary-glow);
                }
                .flatpickr-calendar {
                    background: var(--bg-surface) !important;
                    border: 1px solid var(--border-light) !important;
                    box-shadow: var(--shadow-lg) !important;
                    border-radius: 12px !important;
                    font-family: inherit !important;
                    margin-top: 8px !important;
                    animation: flatpickrFadeIn 0.2s ease-out;
                }
                @keyframes flatpickrFadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .flatpickr-day.selected {
                    background: var(--primary) !important;
                    border-color: var(--primary) !important;
                }
                .flatpickr-day:hover {
                    background: var(--primary-light) !important;
                }
                .flatpickr-months .flatpickr-month {
                    color: var(--text-primary) !important;
                    fill: var(--text-primary) !important;
                }
                .flatpickr-current-month .flatpickr-monthDropdown-months {
                    font-weight: 700 !important;
                }
                .flatpickr-weekday {
                    color: var(--text-muted) !important;
                    font-weight: 600 !important;
                }
                .flatpickr-day {
                    color: var(--text-primary) !important;
                    border-radius: 8px !important;
                }
                .flatpickr-day.flatpickr-disabled {
                    color: var(--text-muted) !important;
                    opacity: 0.3;
                }
                .flatpickr-day.today {
                    border-color: var(--primary) !important;
                }
            `}</style>
        </div>
    );
}
