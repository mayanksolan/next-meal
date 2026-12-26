import { Component } from 'react';
import { Holes } from './Small.jsx';
import { tr } from '../logic/lang.js';

// Shown in place of a blank page when a screen cannot be drawn. Nothing that was saved is lost.
export default class Crash extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    const restart = () => location.replace(location.pathname);
    return (
      <>
        <header className="brand">
          <b>Next Meal</b>
          <span>{tr('Aaj kya banega?', 'आज क्या बनेगा?')}</span>
        </header>
        <main className="pad">
          <Holes />
          <div className="welcome" role="alert">
            <h1>{tr('Something went wrong', 'कुछ गड़बड़ हो गई')}</h1>
            <p>
              {tr(
                'Your dishes and meals are safe. Open Next Meal again.',
                'आपकी डिश और खाना सुरक्षित है। Next Meal फिर से खोलें।',
              )}
            </p>
            <div className="pair">
              <button className="btn" onClick={restart}>
                {tr('Open again', 'फिर से खोलें')}
              </button>
            </div>
          </div>
        </main>
      </>
    );
  }
}
