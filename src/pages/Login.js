import React, { useState } from 'react';
import { supabase } from '../supabase.js';
import { useNavigate, Link } from 'react-router-dom';

// This is a helper function to convert the Base64 text from localStorage back into a file
function base64ToFile(base64, filename, mimeType) {
    const byteCharacters = atob(base64.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new File([byteArray], filename, { type: mimeType });
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    // Step 1: Log the user in
    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
      return;
    }
    const user = signInData.user;
    if (!user) {
      alert('Login failed. Please try again.');
      return;
    }

    // Step 2: Check if a profile already exists for this user
    const { data: existingProfile } = await supabase.from('profiles').select('id').eq('id', user.id).single();

    // Step 3: If no profile exists, create one using the data from localStorage
    if (!existingProfile) {
      const pendingData = localStorage.getItem('pendingProfileData');
      if (pendingData) {
        const parsedData = JSON.parse(pendingData);
        let profilePicUrl = '';

        // Step 3a: Check if there's an image to upload
        if (parsedData.profile_picture_base64 && parsedData.profile_picture_type) {
          const fileExt = parsedData.profile_picture_type.split('/')[1];
          const fileName = `${user.id}.${fileExt}`;
          const imageFile = base64ToFile(parsedData.profile_picture_base64, fileName, parsedData.profile_picture_type);

          // Step 3b: Upload the file now that the user is logged in
          const { error: uploadError } = await supabase.storage.from('profile-pictures').upload(fileName, imageFile, { upsert: true });

          if (uploadError) {
            alert('Error uploading image: ' + uploadError.message);
          } else {
            // Get the public URL of the successfully uploaded image
            const { data: urlData } = supabase.storage.from('profile-pictures').getPublicUrl(fileName);
            profilePicUrl = urlData.publicUrl;
          }
        }

        // Step 3c: Insert all profile data, including the final image URL, into the database
        const { error: insertError } = await supabase.from('profiles').insert({
          id: user.id,
          full_name: parsedData.full_name,
          email: parsedData.email,
          phone: parsedData.phone,
          dob: parsedData.dob,
          role: parsedData.role,
          domain: parsedData.domain,
          business_name: parsedData.business_name,
          description: parsedData.description,
          website: parsedData.website,
          profile_picture: profilePicUrl, // Use the final URL here
          profession_type: parsedData.profession_type,
        });

        if (insertError) {
          alert('Login succeeded, but failed to save your profile information.');
        } else {
          // Important: Clean up the temporary data after it's been saved
          localStorage.removeItem('pendingProfileData');
        }
      }
    }

    // Step 4: Navigate to the homepage after a successful login
    navigate('/');
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-r from-rose-100 to-pink-200 overflow-hidden">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-pink-600 mb-6">Login</h2>
        <form onSubmit={handleLogin} className="space-y-4">
          <input className="w-full border border-pink-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="w-full border border-pink-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" className="w-full bg-pink-600 hover:bg-pink-700 text-white font-semibold py-2 rounded">Login</button>
        </form>
        <p className="mt-4 text-sm text-center text-gray-600">
          Don’t have an account?{' '}
          <Link to="/register" className="text-pink-600 font-semibold hover:underline">Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
