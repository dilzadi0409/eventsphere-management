import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Building2, Calendar, MapPin, ShieldCheck, Users } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [expos, setExpos] = useState([]);

  useEffect(() => {
    api
      .get('/expos?limit=3')
      .then((res) => setExpos(res.data.expos || []))
      .catch(() => {});
  }, []);

  const portalPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'exhibitor' ? '/exhibitor' : '/attendee';

  return (
    <main id="main-content">
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold tracking-wide uppercase">
              Real-Time Expo & Trade Show Operating System
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Orchestrate World-Class Expos with <span className="text-indigo-300">EventSphere</span>
            </h1>
            <p className="text-lg text-indigo-100/90 max-w-xl">
              Unify organizers, exhibitors, and attendees in one real-time workspace — interactive floor plans, live schedule management, instant booth reservations, and deep analytics.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {isAuthenticated ? (
                <Link to={portalPath} className="btn-primary bg-indigo-500 hover:bg-indigo-400 px-6 py-3 text-base">
                  Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary bg-indigo-500 hover:bg-indigo-400 px-6 py-3 text-base">
                    Create Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="btn-secondary bg-white/10 text-white border-white/20 hover:bg-white/20 px-6 py-3 text-base"
                  >
                    Sign In
                  </Link>
                </>
              )}
              <Link
                to="/expos"
                className="btn-secondary bg-transparent text-indigo-100 border-indigo-400/40 hover:bg-white/10 px-6 py-3 text-base"
              >
                Explore Expos
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Admin Command Center',
                desc: 'Create expos, allocate floor plan booths, review exhibitors, and track live KPIs.',
              },
              {
                icon: Building2,
                title: 'Exhibitor Portal',
                desc: 'Apply with documents, reserve booths on live floor plans, and showcase products.',
              },
              {
                icon: Users,
                title: 'Attendee Experience',
                desc: 'Register for sessions, bookmark talks, search exhibitors, and message booths.',
              },
              {
                icon: BarChart3,
                title: 'Real-Time Analytics',
                desc: 'Live Socket.io updates for schedules, booth traffic, and attendee engagement.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-white/10 backdrop-blur border border-white/15 space-y-2"
                >
                  <Icon className="w-6 h-6 text-indigo-300" />
                  <h2 className="font-semibold text-base text-white">{item.title}</h2>
                  <p className="text-sm text-indigo-100/80">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Upcoming Expos</h2>
            <p className="text-sm text-slate-600 mt-1">Browse schedules, floor plans, and participating exhibitors.</p>
          </div>
          <Link to="/expos" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1">
            View all expos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {expos.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">
            No expos published yet. Sign in as an Admin to create your first expo.
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {expos.map((expo) => (
              <article key={expo._id} className="card p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 capitalize">
                      {expo.status}
                    </span>
                    <span className="text-xs text-slate-500">{expo.theme}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{expo.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-3">{expo.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                    {new Date(expo.startDate).toLocaleDateString()} – {new Date(expo.endDate).toLocaleDateString()}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="truncate">{expo.location}</span>
                  </p>
                  <Link to={`/expos/${expo._id}`} className="btn-primary w-full mt-3">
                    View Expo Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
