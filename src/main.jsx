import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AppProvider } from './core/store'
import './index.css'

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="min-h-screen grid place-items-center bg-slate-100 dark:bg-[#0b0714] p-6 text-center">
          <div>
            <p className="text-2xl font-black text-violet-700 dark:text-violet-300">কিছু একটা ভেঙেছে 🛠️</p>
            <p className="mt-2 text-sm text-slate-500">পেজ রিলোড করো — তোমার ডাটা নিরাপদ।</p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Boundary>
      <AppProvider>
        <App />
      </AppProvider>
    </Boundary>
  </StrictMode>
)
