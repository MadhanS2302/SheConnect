import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import { useNavigate } from 'react-router-dom';

const Verify = () => {
  const [message, setMessage] = useState('Verifying your email...');
  const navigate = useNavigate();

  const base64ToBlob = (base64, contentType) => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: contentType });
  };

  useEffect(() => {
    const insertProfile = async (user) => {
      try {
        const storedProfile = localStorage.getItem('pendingProfileData');
        if (!storedProfile) {
          setMessage('No profile data found. Please register again.');
          return;
        }

        const profileData = JSON.parse(storedProfile);
        let profilePicUrl = '';

        // Upload profile picture if exists
        if (profileData.profile_picture_base64 && profileData.profile_picture_type) {
          const base64Data = profileData.profile_picture_base64.split(',')[1];
          const fileExt = profileData.profile_picture_type.split('/').pop();
          const fileName = `${user.id}-${Date.now()}.${fileExt}`;

          const blob = base64ToBlob(base64Data, profileData.profile_picture_type);
          const { error: uploadError } = await supabase.storage
            .from('profile-pictures')
            .upload(fileName, blob, {
              contentType: profileData.profile_picture_type,
              upsert: true,
            });

          if (uploadError) {
            console.error('Upload error:', uploadError.message);
            setMessage('Failed to upload profile picture.');
            return;
          }

          const { data: urlData } = supabase.storage
            .from('profile-pictures')
            .getPublicUrl(fileName);

          profilePicUrl = urlData.publicUrl;
        }

        // Insert profile into table
        const { error: insertError } = await supabase
          .from('profiles')
          .insert([{
            id: user.id,
            full_name: profileData.full_name,
            phone: profileData.phone,
            dob: profileData.dob,
            email: profileData.email,
            role: profileData.role,
            domain: profileData.domain || null,
            business_name: profileData.business_name || null,
            description: profileData.description || null,
            website: profileData.website || null,
            profession_type: profileData.profession_type || null,
            company: profileData.company || null,
            bio: profileData.bio || null,
            linkedin: profileData.linkedin || null,
            profile_picture: profilePicUrl,
          }]);

        if (insertError) {
          console.error('Insert profile error:', insertError.message);
          if (insertError.code === '23505') {
            setMessage('Profile already exists. Redirecting...');
            setTimeout(() => navigate('/login'), 3000);
          } else {
            setMessage('Failed to save profile info.');
          }
          return;
        }

        localStorage.removeItem('pendingProfileData');
        setMessage('Email verified and profile created! Redirecting...');
        setTimeout(() => navigate('/login'), 3000);

      } catch (error) {
        console.error('Unexpected error:', error);
        setMessage('Unexpected error occurred. Please try again.');
      }
    };

    // Wait for auth state change
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        console.log('Signed in after email verification:', session.user);
        insertProfile(session.user);
      }
    });

    // Try to restore session manually in case user is already signed in
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        console.log('Session restored:', session.user);
        insertProfile(session.user);
      }
    })();

    return () => {
      listener?.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <p className="text-xl font-semibold">{message}</p>
    </div>
  );
};

export default Verify;
