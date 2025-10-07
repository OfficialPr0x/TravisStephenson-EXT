import React from 'react';

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: 'primary' | 'secondary' | 'white';
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  color = 'primary',
  label
}) => {
  const sizeClass = {
    small: 'ghl-spinner-sm',
    medium: 'ghl-spinner-md',
    large: 'ghl-spinner-lg'
  }[size];

  const colorClass = {
    primary: 'ghl-spinner-primary',
    secondary: 'ghl-spinner-secondary',
    white: 'ghl-spinner-white'
  }[color];

  return (
    <div className="ghl-spinner-container">
      <div className={`ghl-spinner ${sizeClass} ${colorClass}`}>
        <div></div>
        <div></div>
        <div></div>
        <div></div>
      </div>
      {label && <div className="ghl-spinner-label">{label}</div>}
    </div>
  );
}; 