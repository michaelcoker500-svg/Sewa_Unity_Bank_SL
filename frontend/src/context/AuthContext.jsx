import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

function chooseRole(roleNames) {
  if (roleNames.includes('admin')) return 'admin';
  if (roleNames.includes('staff')) return 'staff';
  return 'customer';
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('customer');
  const [loading, setLoading] = useState(isSupabaseConfigured());
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return undefined;
    }

    let active = true;

    const applySession = async (session) => {
      if (!session?.user) {
        if (active) {
          setUser(null);
          setRole('customer');
          setLoading(false);
        }
        return;
      }

      const authUser = session.user;
      const { data: assignments, error: assignmentsError } = await supabase
        .from('user_roles')
        .select('role_id')
        .eq('user_id', authUser.id);

      let verifiedRole = 'customer';
      if (assignmentsError) {
        if (active) setAuthError('Could not verify the account role. Customer access only.');
      } else if (assignments?.length) {
        const { data: roleRows, error: rolesError } = await supabase
          .from('roles')
          .select('role_name')
          .in('id', assignments.map((assignment) => assignment.role_id));

        if (rolesError) {
          if (active) setAuthError('Could not verify the account role. Customer access only.');
        } else {
          verifiedRole = chooseRole((roleRows || []).map((row) => row.role_name));
        }
      }

      if (active) {
        setRole(verifiedRole);
        setUser({
          id: authUser.id,
          email: authUser.email,
          name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User',
          role: verifiedRole,
        });
        setLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        if (active) setAuthError('Could not restore the signed-in session.');
        return;
      }
      return applySession(data.session);
    }).finally(() => {
      if (active) setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        void applySession(null);
        return;
      }
      setLoading(true);
      window.setTimeout(() => {
        void applySession(session);
      }, 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const loginWithSupabase = async (email, password) => {
    setAuthError(null);
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase Auth is not configured. Demo role access is disabled.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
      return { success: false, error: error.message };
    }
    return { success: true, user: data.user, session: data.session };
  };

  const registerWithSupabase = async (email, password, fullName) => {
    setAuthError(null);
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase Auth is not configured. Registration is unavailable.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) {
      setAuthError(error.message);
      return { success: false, error: error.message };
    }
    return { success: true, user: data.user, session: data.session };
  };

  const logout = async () => {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    setUser(null);
    setRole('customer');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        authError,
        loginWithSupabase,
        registerWithSupabase,
        logout,
        isSupabaseConfigured: isSupabaseConfigured(),
        isDemoMode: false,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
