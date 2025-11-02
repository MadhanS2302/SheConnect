import React, { useState } from 'react';
import { supabase } from '../supabase.js';
import { useNavigate } from 'react-router-dom';

// Convert image file to Base64 text
const toBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => resolve(reader.result);
  reader.onerror = error => reject(error);
});

const Register = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [domain, setDomain] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [professionType, setProfessionType] = useState('');
  const [company, setCompany] = useState('');
  const [bio, setBio] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [profilePicFile, setProfilePicFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Create Supabase Auth user
    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: 'http://localhost:3000/verify',
      },
    });

    if (authError) {
      alert(authError.message);
      setLoading(false);
      return;
    }

    // Convert profile picture to base64
    let profilePicBase64 = '';
    if (profilePicFile) {
      try {
        profilePicBase64 = await toBase64(profilePicFile);
      } catch (error) {
        alert("Error converting image");
        setLoading(false);
        return;
      }
    }

    // Prepare data for localStorage
    const profileData = {
      full_name: fullName,
      phone,
      dob,
      email,
      role,
      domain: role === 'entrepreneur' ? domain : null,
      business_name: role === 'entrepreneur' ? businessName : null,
      description: role === 'entrepreneur' ? description : null,
      website: role === 'entrepreneur' ? website : null,
      profession_type: role === 'investor' ? professionType : null,
      company: role === 'investor' ? company : null,
      bio: role === 'investor' ? bio : null,
      linkedin: role === 'investor' ? linkedin : null,
      profile_picture_base64: profilePicBase64,
      profile_picture_type: profilePicFile ? profilePicFile.type : null,
    };

    localStorage.setItem('pendingProfileData', JSON.stringify(profileData));

    alert('Registration successful! Please verify your email.');
    navigate('/login');
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto p-4 bg-white rounded shadow mt-10">
      <h2 className="text-2xl font-semibold mb-4 text-center">Register</h2>
      <form onSubmit={handleRegister}>
        <input
          type="text"
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        />
        <input
          type="tel"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        />
        <input
          type="date"
          value={dob}
          onChange={(e) => setDob(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        />

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="border w-full p-2 rounded mb-3"
          required
        >
          <option value="">Select Role</option>
          <option value="entrepreneur">Entrepreneur</option>
          <option value="investor">Investor</option>
        </select>

        {/* Entrepreneur Fields */}
        {role === 'entrepreneur' && (
          <>
            <input
              type="text"
              placeholder="Domain (e.g., Fashion, Tech)"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="border w-full p-2 rounded mb-3"
              required
            />
            <input
              type="text"
              placeholder="Business Name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="border w-full p-2 rounded mb-3"
              required
            />
            <textarea
              placeholder="Business Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border w-full p-2 rounded mb-3"
              required
            />
            <input
              type="url"
              placeholder="Website or Social Media Link"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="border w-full p-2 rounded mb-3"
            />
            <label className="block mb-1 font-semibold">Upload Profile Picture</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setProfilePicFile(e.target.files[0])}
              className="border w-full p-2 rounded mb-3"
            />
          </>
        )}

        {/* Investor Fields */}
        {role === 'investor' && (
          <>
            <input
              type="text"
              placeholder="Profession Type (e.g., Angel Investor)"
              value={professionType}
              onChange={(e) => setProfessionType(e.target.value)}
              className="border w-full p-2 rounded mb-3"
              required
            />
            <input
              type="text"
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="border w-full p-2 rounded mb-3"
            />
            <textarea
              placeholder="Short Bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="border w-full p-2 rounded mb-3"
            />
            <input
              type="url"
              placeholder="LinkedIn Profile"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              className="border w-full p-2 rounded mb-3"
            />
            <label className="block mb-1 font-semibold">Upload Profile Picture</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setProfilePicFile(e.target.files[0])}
              className="border w-full p-2 rounded mb-3"
            />
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`bg-pink-600 text-white px-4 py-2 rounded w-full hover:bg-pink-700 transition ${
            loading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
    </div>
  );
};

export default Register;
