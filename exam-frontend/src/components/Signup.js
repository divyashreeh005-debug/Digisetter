
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa'; 



const Signup = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
 


  const isStrongPassword = (password) => {
    const lengthCheck = password.length >= 8;
    const numberCheck = /\d/.test(password);
    const specialCharCheck = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return lengthCheck && numberCheck && specialCharCheck;
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!isStrongPassword(password)) {
      alert("Password must be at least 8 characters long and include at least one number and one special character.");
      return;
    }

    try {
      await axios.post('http://127.0.0.1:8000/api/signup/', {
        username,
        email,
        password
      });
      alert('Registered successful!y');
      navigate('/login');
    } catch (error) {
      alert('Registration failed: ' + (error.response?.data?.error || 'Unknown error'));
    }
  };

  return (
    <div className="container mt-5">
      <div className="row shadow-lg rounded overflow-hidden">
        <div className="col-md-6 p-0">
          <img
            src="https://www.ashaclasses.in/wp-content/uploads/2024/03/ae.png"
            alt="Signup visual"
            className="img-fluid h-100 w-100 object-fit-cover"
            style={{ objectFit: 'cover', height: '100%' }}
          />
        </div>

        <div className="col-md-6 p-5 bg-light">
          <h2 className="mb-4">Teacher Registration</h2>
          <form onSubmit={handleSignup}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="form-control mb-3"
              required
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="form-control mb-3"
              type="email"
              required
            />
            {/* <input
              type="password"
               value={password}
               onChange={(e) => setPassword(e.target.value)}
               placeholder="Password"
               className="form-control mb-4"
               required
             /> */}
{/* eye toggle */}
              <div className="input-group mb-4">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="form-control"
                required
              />
              <span
                className="input-group-text"
                onClick={() => setShowPassword((prev) => !prev)}
                style={{ cursor: "pointer" }}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>

            <button type="submit" className="btn btn-dark w-100">
               Register
             </button>
           </form>
         </div>
       </div>
    </div>   );
 };

 export default Signup;

