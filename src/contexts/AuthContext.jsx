import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('forgetrack_mock_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, []);

  const loginMentor = async (email, password) => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
      
    if (data && (password === 'nischay123' || password === 'varun123')) {
      setUser(data);
      localStorage.setItem('forgetrack_mock_user', JSON.stringify(data));
      return { data: { user: data }, error: null };
    }
    return { error: { message: 'Invalid mentor credentials' } };
  };

  const loginStudent = async (usn, password) => {
    const email = `${usn.toLowerCase()}@forge.local`;
    // Check if user exists, if not, see if student exists to mock on the fly
    let { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (!data) {
      const { data: student } = await supabase
        .from('students')
        .select('*')
        .eq('usn', usn.toUpperCase())
        .single();

      if (student) {
        // Create the user row on the fly
        const { data: newUser } = await supabase
          .from('users')
          .insert({
            email,
            role: 'student',
            student_id: student.id,
            display_name: student.name
          })
          .select()
          .single();
        data = newUser;
      }
    }
      
    if (data && password.toLowerCase() === usn.toLowerCase()) {
      setUser(data);
      localStorage.setItem('forgetrack_mock_user', JSON.stringify(data));
      return { data: { user: data }, error: null };
    }
    return { error: { message: 'Invalid student credentials' } };
  };

  const updatePassword = async (newPassword) => {
    return { data: {}, error: null };
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('forgetrack_mock_user');
    return { error: null };
  };

  const value = { user, loginMentor, loginStudent, updatePassword, logout, loading };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
