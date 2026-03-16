// import React, { useState } from "react";
// import axios from "axios";
// import "./Signup.css";
// import illustration from "../../assets/Signup_img.png";
// import { Link, useNavigate } from "react-router-dom";
// import { useAuth } from "../../context/AuthContext";
// import toast from "react-hot-toast";

// const API_BASE = import.meta.env.VITE_API_BASE_URL;

// const Signup: React.FC = () => {
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [location, setLocation] = useState("");
//   const [password, setPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [agree, setAgree] = useState(false);

//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//   const [loading, setLoading] = useState(false);

//   const navigate = useNavigate();
//   const { login } = useAuth();

//   const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault();
//     if (!agree) {
//       toast.error("Please accept the terms and privacy policies.");
//       return;
//     }
//     if (password !== confirmPassword) {
//       toast.error("Passwords do not match.");
//       return;
//     }
//     if (password.length < 5) {
//       toast.error("Password must be at least 5 characters.");
//       return;
//     }

//     try {
//       setLoading(true);

//       const res = await axios.post(`${API_BASE}/api/auth/createuser`, {
//         name,
//         email,
//         password,
//         location,
//       });

//       if (res.data.success) {
//         // Use auth context to login and fetch user data
//         await login(res.data.authtoken);
//         toast.success("Account created successfully! Redirecting...");
//         setTimeout(() => navigate("/", { replace: true }), 500);
//       } else {
//         toast.error(res.data.error || "Signup failed.");
//       }
//     } catch (err: any) {
//       const msg =
//         err.response?.data?.error ||
//         err.response?.data?.errors?.[0]?.msg ||
//         "Signup failed.";
//       toast.error(msg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="signup-page">
//       <div className="signup-container">
//         {/* LEFT Side Image code */}
//         <div className="signup-right">
//           <div className="signup-illustration-card">
//             <img
//               src={illustration}
//               alt="Secure signup illustration"
//               className="signup-hero"
//             />
//           </div>
//         </div>

//         {/* Right side form*/}
//         <div className="signup-left">
//           <div className="signup-left-content">
//             <h2 className="signup-brand">ArchiFlow</h2>
//             <p className="signup-subtitle">Let&apos;s get you registered!</p>
//             <h1 className="signup-title">Sign up</h1>

//             <form
//               className="signup-form"
//               onSubmit={handleSubmit}
//               autoComplete="off"
//             >
//               <label className="signup-label">
//                 Full Name
//                 <input
//                   className="signup-input"
//                   type="text"
//                   value={name}
//                   onChange={(e) => setName(e.target.value)}
//                   required
//                 />
//               </label>

//               <label className="signup-label">
//                 Email
//                 <input
//                   className="signup-input"
//                   type="email"
//                   value={email}
//                   onChange={(e) => setEmail(e.target.value)}
//                   required
//                 />
//               </label>

//               <label className="signup-label">
//                 Location
//                 <input
//                   className="signup-input"
//                   type="text"
//                   value={location}
//                   onChange={(e) => setLocation(e.target.value)}
//                   required
//                 />
//               </label>

//               <div className="password-row-2col">
//                 <div className="password-group">
//                   <label className="signup-label">
//                     Password
//                     <div className="signup-input-wrapper">
//                       <input
//                         className="signup-input"
//                         type={showPassword ? "text" : "password"}
//                         value={password}
//                         onChange={(e) => setPassword(e.target.value)}
//                         required
//                         autoComplete="new-password"
//                       />
//                       <button
//                         type="button"
//                         className="password-toggle"
//                         onClick={() => setShowPassword((prev) => !prev)}
//                         aria-label="Toggle password visibility"
//                       >
//                         {showPassword ? "🙈" : "👁"}
//                       </button>
//                     </div>
//                   </label>
//                 </div>

//                 <div className="password-group">
//                   <label className="signup-label">
//                     Confirm Password
//                     <div className="signup-input-wrapper">
//                       <input
//                         className="signup-input"
//                         type={showConfirmPassword ? "text" : "password"}
//                         value={confirmPassword}
//                         onChange={(e) => setConfirmPassword(e.target.value)}
//                         required
//                         autoComplete="new-password"
//                       />
//                       <button
//                         type="button"
//                         className="password-toggle"
//                         onClick={() => setShowConfirmPassword((prev) => !prev)}
//                         aria-label="Toggle confirm password visibility"
//                       >
//                         {showConfirmPassword ? "🙈" : "👁"}
//                       </button>
//                     </div>
//                   </label>
//                 </div>
//               </div>

//               <div className="signup-terms">
//                 <label className="signup-terms-label">
//                   <input
//                     type="checkbox"
//                     checked={agree}
//                     onChange={(e) => setAgree(e.target.checked)}
//                   />
//                   <span>
//                     I agree to all the{" "}
//                     <span className="link-highlight">Terms</span> and{" "}
//                     <span className="link-highlight">Privacy Policies</span>
//                   </span>
//                 </label>
//               </div>

//               <div className="signup-actions">
//                 <button className="signup-btn" type="submit" disabled={loading}>
//                   {loading ? "CREATING..." : "SIGN UP →"}
//                 </button>

//                 <p className="signup-bottom-text">
//                   Already have an account?{" "}
//                   <Link to="/login" className="signup-bottom-link">
//                     Login
//                   </Link>
//                 </p>
//               </div>
//             </form>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Signup;

import React, { useState } from "react";
import axios from "axios";
import "./Signup.css";
import illustration from "../../assets/Signup_img.png";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const Signup: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  const navigate = useNavigate();
  const { login } = useAuth();

  const validateForm = () => {
    const newErrors: any = {};

    if (!name.trim()) {
      newErrors.name = "Full name is required";
    }

    if (!email.trim()) {
      newErrors.email = "Email is required";
    }

    if (!location.trim()) {
      newErrors.location = "Location is required";
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{12,16}$/;

    if (!passwordRegex.test(password)) {
      newErrors.password =
        "Password must be 12–16 characters with uppercase, lowercase, number and symbol";
    }

    const weakWords = ["password", "123456", "qwerty", "admin"];

    if (weakWords.some((word) => password.toLowerCase().includes(word))) {
      newErrors.password = "Password contains common dictionary word";
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!agree) {
      newErrors.agree = "You must accept the terms and privacy policies";
    }

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});

    try {
      setLoading(true);

      const res = await axios.post(`${API_BASE}/api/auth/createuser`, {
        name,
        email,
        password,
        location,
      });

      if (res.data.success) {
        await login(res.data.authtoken);
        toast.success("Account created successfully! Redirecting...");
        setTimeout(() => navigate("/", { replace: true }), 500);
      } else {
        toast.error(res.data.error || "Signup failed.");
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.errors?.[0]?.msg ||
        "Signup failed.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-container">

        {/* LEFT IMAGE */}
        <div className="signup-right">
          <div className="signup-illustration-card">
            <img
              src={illustration}
              alt="Secure signup illustration"
              className="signup-hero"
            />
          </div>
        </div>

        {/* FORM */}
        <div className="signup-left">
          <div className="signup-left-content">

            <h2 className="signup-brand">ArchiFlow</h2>
            <p className="signup-subtitle">Let's get you registered!</p>
            <h1 className="signup-title">Sign up</h1>

            <form
              className="signup-form"
              onSubmit={handleSubmit}
              autoComplete="off"
              noValidate
            >

              {/* NAME */}
              <label className="signup-label">
                Full Name
                <input
                  className="signup-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <p className="error-text">{errors.name}</p>}
              </label>

              {/* EMAIL */}
              <label className="signup-label">
                Email
                <input
                  className="signup-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <p className="error-text">{errors.email}</p>}
              </label>

              {/* LOCATION */}
              <label className="signup-label">
                Location
                <input
                  className="signup-input"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                {errors.location && (
                  <p className="error-text">{errors.location}</p>
                )}
              </label>

              <div className="password-section">

  <div className="password-row-2col">

    <div className="password-group input-with-error">
      <label className="signup-label">
        Password
        <div className="signup-input-wrapper">
          <input
            className="signup-input"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? "🙈" : "👁"}
          </button>
        </div>
      </label>
    </div>

    <div className="password-group input-with-error">
      <label className="signup-label">
        Confirm Password
        <div className="signup-input-wrapper">
          <input
            className="signup-input"
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
          >
            {showConfirmPassword ? "🙈" : "👁"}
          </button>
        </div>
      </label>
    </div>

  </div>

  {/* ERROR BELOW BOTH BOXES */}
  <p className="error-text password-error">
    {errors.password }<br/>{ errors.confirmPassword} 
  </p>

</div>

              {/* TERMS */}
              <div className="signup-terms">
                <label className="signup-terms-label">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>
                    I agree to all the{" "}
                    <span className="link-highlight">Terms</span> and{" "}
                    <span className="link-highlight">Privacy Policies</span>
                  </span>
                </label>
                {errors.agree && (
                  <p className="error-text">{errors.agree}</p>
                )}
              </div>

              {/* BUTTON */}
              <div className="signup-actions">
                <button
                  className="signup-btn"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "CREATING..." : "SIGN UP →"}
                </button>

                <p className="signup-bottom-text">
                  Already have an account?{" "}
                  <Link to="/login" className="signup-bottom-link">
                    Login
                  </Link>
                </p>
              </div>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;