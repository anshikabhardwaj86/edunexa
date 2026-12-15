// What we send to the browser. Never includes the password.
const formatUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  profileImage: u.profileImage,
  bio: u.bio,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

export default formatUser;