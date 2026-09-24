'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check, CheckCheck, Circle, Layers, LockKeyhole } from 'lucide-react';
import { Brand } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { post } from '@/lib/api';
import type { Session } from '@/lib/types';

const schema = z.object({
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(1, 'Enter your password.'),
});
const LoginPage = () => {
  const router = useRouter();
  const cache = useQueryClient();
  const [showLogin, setShowLogin] = useState(false);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const auth = useMutation({
    mutationFn: (values?: z.infer<typeof schema>) =>
      values
        ? post<Session>('/auth/login', values)
        : post<Session>('/auth/demo', { role: 'manager' }),
    onSuccess: (data) => {
      cache.clear();
      cache.setQueryData(['session'], data);
      router.push('/dashboard');
    },
  });
  return (
    <div className="login-page">
      <section className="login-story">
        <Brand />
        <div className="login-story-content">
          <div className="eyebrow light">GOOD WORK. GREAT COLLABORATION.</div>
          <h1>
            Less back-and-forth.
            <br />
            <span>More moving forward.</span>
          </h1>
          <p>
            Give every project a shared home.
            <br />
            Keep your clients in the loop, and your work in flow.
          </p>
          <div className="login-project">
            <div className="login-project-top">
              <span className="project-icon blue">
                <Layers size={22} />
              </span>
              <div>
                <strong>Website redesign</strong>
                <span>Acme Studio</span>
              </div>
              <span className="pill pill-review">In review</span>
            </div>
            <div className="login-project-line">
              <span>
                <Check size={16} />
                Discovery & strategy
              </span>
              <span>Done</span>
            </div>
            <div className="login-project-line">
              <span>
                <Check size={16} />
                Design foundations
              </span>
              <span>Done</span>
            </div>
            <div className="login-project-line current">
              <span>
                <Circle size={16} />
                Homepage visual design
              </span>
              <span>Your review</span>
            </div>
            <div className="login-approval">
              <CheckCheck size={20} />
              <div>
                <strong>Good things happen together.</strong>
                <span>One place for feedback and the final yes.</span>
              </div>
            </div>
          </div>
        </div>
        <div className="login-story-footer">Built for the people behind the projects.</div>
      </section>
      <section className="login-form-section">
        <div className="login-form">
          <div className="eyebrow">YOUR NEXT GREAT PROJECT STARTS HERE</div>
          <h2>A clearer way to work.</h2>
          <p>
            Projects, conversations, and approvals.
            <br />
            Finally on the same page.
          </p>
          <Button
            className="demo-cta"
            disabled={auth.isPending}
            onClick={() => auth.mutate(undefined)}
          >
            {auth.isPending ? 'Opening your workspace…' : 'Explore the demo'}
            <ArrowRight size={19} />
          </Button>
          <div className="demo-assurance">
            <LockKeyhole size={14} />
            No signup. Your own private demo.
          </div>
          <div className="form-divider">
            <span>Already have a workspace?</span>
          </div>
          {showLogin ? (
            <form onSubmit={form.handleSubmit((values) => auth.mutate(values))}>
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  {...form.register('email')}
                  placeholder="you@studio.com"
                />
              </label>
              {form.formState.errors.email && (
                <span className="field-error">{form.formState.errors.email.message}</span>
              )}
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  {...form.register('password')}
                />
              </label>
              {form.formState.errors.password && (
                <span className="field-error">{form.formState.errors.password.message}</span>
              )}
              <Button
                variant="secondary"
                disabled={auth.isPending}
                type="submit"
                className="full-width"
              >
                Sign in
              </Button>
            </form>
          ) : (
            <Button variant="secondary" className="full-width" onClick={() => setShowLogin(true)}>
              Sign in to your workspace
            </Button>
          )}
          {auth.error && (
            <p className="field-error" role="alert">
              {auth.error.message}
            </p>
          )}
          <p className="login-footnote">A calm space for ambitious teams.</p>
        </div>
      </section>
    </div>
  );
};
export default LoginPage;
