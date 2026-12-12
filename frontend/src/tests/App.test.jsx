import { render, screen } from '@testing-library/react';
import App from '../App.jsx';

describe('App smoke test', () => {
  it('renders Eventify heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Eventify/i })).toBeInTheDocument();
  });
});
