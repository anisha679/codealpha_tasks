import React, { useCallback, useEffect, useState } from 'react';
import {
  Heart, MessageCircle, Home, UserRound, Users, LogOut, Plus,
  Search, Image as ImageIcon, Send, Trash2, X, LoaderCircle,
  Bell, Bookmark, CheckCheck, Pencil, ArrowLeft
} from 'lucide-react';

const API = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('connectly_token');

const request = async (path, options = {}) => {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.');
  }

  return data;
};

const avatar = user =>
  user?.avatar ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=e9e7ff&color=5548bd&bold=true`;

const dateText = date =>
  new Date(date).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('connectly_user'));
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState('feed');
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [people, setPeople] = useState([]);
  const [profile, setProfile] = useState(null);
  const [profilePosts, setProfilePosts] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    username: '',
    email: '',
    password: ''
  });

  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [search, setSearch] = useState('');
  const [commentText, setCommentText] = useState({});
  const [editForm, setEditForm] = useState({
    name: '',
    bio: '',
    avatar: ''
  });

  const flash = message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const loadPosts = useCallback(async () => {
    const data = await request('/posts');
    setPosts(data.posts || []);
  }, []);

  const loadPeople = useCallback(async () => {
    const data = await request('/users');
    setPeople(data.users || []);
  }, []);

  const loadProfile = useCallback(async username => {
    const data = await request(`/users/${username}`);
    setProfile(data.user);
    setProfilePosts(data.posts || []);
  }, []);

  const loadSavedPosts = useCallback(async () => {
    const data = await request('/users/saved/posts');
    setSavedPosts(data.posts || []);
  }, []);

  const loadNotifications = useCallback(async () => {
    const data = await request('/notifications');
    setNotifications(data.notifications || []);
  }, []);

  useEffect(() => {
    if (!user || !getToken()) return;

    setLoading(true);

    Promise.all([
      loadPosts(),
      loadPeople(),
      loadNotifications()
    ])
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, loadPosts, loadPeople, loadNotifications]);

  const saveSession = data => {
    localStorage.setItem('connectly_token', data.token);
    localStorage.setItem('connectly_user', JSON.stringify(data.user));
    setUser(data.user);
    setPage('feed');
    setError('');
  };

  const submitAuth = async event => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint =
        authMode === 'login' ? '/auth/login' : '/auth/register';

      const data = await request(endpoint, {
        method: 'POST',
        body: JSON.stringify(authForm)
      });

      saveSession(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('connectly_token');
    localStorage.removeItem('connectly_user');
    setUser(null);
    setPage('feed');
    setPosts([]);
    setSavedPosts([]);
    setProfile(null);
    setNotifications([]);
  };

  const createPost = async event => {
    event.preventDefault();
    setError('');

    try {
      await request('/posts', {
        method: 'POST',
        body: JSON.stringify({
          text: postText,
          image: postImage
        })
      });

      setPostText('');
      setPostImage('');
      await loadPosts();
      flash('Your post has been published!');
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleLike = async postId => {
    try {
      const data = await request(`/posts/${postId}/like`, {
        method: 'POST'
      });

      const updateList = list =>
        list.map(post =>
          post._id === postId
            ? {
                ...post,
                likes: data.liked
                  ? [...post.likes, user._id]
                  : post.likes.filter(
                      id => String(id?._id || id) !== String(user._id)
                    )
              }
            : post
        );

      setPosts(updateList);
      setSavedPosts(updateList);
      setProfilePosts(updateList);
      loadNotifications().catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  };

  const addComment = async (event, postId) => {
    event.preventDefault();

    const text = commentText[postId] || '';
    if (!text.trim()) return;

    try {
      const data = await request(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });

      const updateList = list =>
        list.map(post => post._id === postId ? data.post : post);

      setPosts(updateList);
      setSavedPosts(updateList);
      setProfilePosts(updateList);

      setCommentText(old => ({
        ...old,
        [postId]: ''
      }));

      loadNotifications().catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  };

  const deletePost = async postId => {
    if (!window.confirm('Delete this post?')) return;

    try {
      await request(`/posts/${postId}`, {
        method: 'DELETE'
      });

      setPosts(old => old.filter(p => p._id !== postId));
      setSavedPosts(old => old.filter(p => p._id !== postId));
      setProfilePosts(old => old.filter(p => p._id !== postId));

      flash('Post deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleSave = async postId => {
    try {
      const data = await request(`/users/saved/${postId}/toggle`, {
        method: 'POST'
      });

      await loadSavedPosts();

      flash(data.saved ? 'Post saved!' : 'Post removed from saved posts.');
    } catch (err) {
      setError(err.message);
    }
  };

  const followUser = async person => {
    try {
      const data = await request(`/users/${person._id}/follow`, {
        method: 'POST'
      });

      setPeople(old =>
        old.map(p =>
          p._id === person._id
            ? {
                ...p,
                followers: data.following
                  ? [...(p.followers || []), user._id]
                  : (p.followers || []).filter(
                      id => String(id?._id || id) !== String(user._id)
                    )
              }
            : p
        )
      );

      if (profile?._id === person._id) {
        await loadProfile(person.username);
      }

      loadNotifications().catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  };

  const openProfile = async username => {
    try {
      await loadProfile(username);
      setPage('profile');
    } catch (err) {
      setError(err.message);
    }
  };

  const beginEditProfile = () => {
    setEditForm({
      name: user.name || '',
      bio: user.bio || '',
      avatar: user.avatar || ''
    });

    setPage('edit');
  };

  const saveProfile = async event => {
    event.preventDefault();

    try {
      const data = await request('/users/profile/me', {
        method: 'PUT',
        body: JSON.stringify(editForm)
      });

      setUser(data.user);
      localStorage.setItem('connectly_user', JSON.stringify(data.user));

      await loadProfile(data.user.username);
      setPage('profile');

      flash('Profile updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const openSaved = async () => {
    try {
      await loadSavedPosts();
      setPage('saved');
    } catch (err) {
      setError(err.message);
    }
  };

  const openNotifications = async () => {
    try {
      await loadNotifications();
      setPage('notifications');
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await request('/notifications/read-all', {
        method: 'PUT'
      });

      await loadNotifications();
      flash('All notifications marked as read.');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteNotification = async id => {
    try {
      await request(`/notifications/${id}`, {
        method: 'DELETE'
      });

      setNotifications(old => old.filter(n => n._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const isFollowing = person =>
    (person.followers || []).some(
      id => String(id?._id || id) === String(user._id)
    );

  const isSaved = postId =>
    savedPosts.some(post => String(post._id) === String(postId));

  const filteredPeople = people.filter(person =>
    `${person.name} ${person.username}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (!user) {
    return (
      <div className="auth-screen">
        <div className="auth-art">
          <div className="brand-mark">c.</div>
          <div>
            <span className="eyebrow">YOUR PEOPLE. YOUR MOMENTS.</span>
            <h1>Make every<br />connection count.</h1>
            <p>
              A little place to share what matters, find your people,
              and stay connected.
            </p>
          </div>
          <div className="art-bubbles">
            <span>✦</span><span>♡</span><span>✳</span>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-box">
            <div className="mobile-brand">connectly<span>.</span></div>
            <span className="eyebrow">WELCOME TO CONNECTLY</span>

            <h2>
              {authMode === 'login'
                ? 'Good to see you again'
                : 'Create your account'}
            </h2>

            <p className="muted">
              {authMode === 'login'
                ? 'Sign in to catch up with your community.'
                : 'Join the conversation and meet your community.'}
            </p>

            {error && <div className="alert error">{error}</div>}

            <form onSubmit={submitAuth} className="stack-form">
              {authMode === 'register' && (
                <>
                  <label>
                    Full name
                    <input
                      required
                      value={authForm.name}
                      onChange={e =>
                        setAuthForm({ ...authForm, name: e.target.value })
                      }
                      placeholder="Your name"
                    />
                  </label>

                  <label>
                    Username
                    <input
                      required
                      minLength="3"
                      value={authForm.username}
                      onChange={e =>
                        setAuthForm({ ...authForm, username: e.target.value })
                      }
                      placeholder="choose_a_username"
                    />
                  </label>
                </>
              )}

              <label>
                Email address
                <input
                  required
                  type="email"
                  value={authForm.email}
                  onChange={e =>
                    setAuthForm({ ...authForm, email: e.target.value })
                  }
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Password
                <input
                  required
                  minLength="6"
                  type="password"
                  value={authForm.password}
                  onChange={e =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                  placeholder="At least 6 characters"
                />
              </label>

              <button className="primary-btn full" disabled={loading}>
                {loading
                  ? 'Please wait…'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <p className="switch-auth">
              {authMode === 'login'
                ? 'New to Connectly?'
                : 'Already have an account?'}
              <button
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {authMode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>

            <div className="auth-foot">
              A friendly space to be yourself. ✨
            </div>
          </div>
        </div>
      </div>
    );
  }

  // IMPORTANT: This is a normal function, not a component declared
  // inside App. This prevents comment inputs from losing focus.

  const renderPostCard = post => {
    const liked = (post.likes || []).some(
      id => String(id?._id || id) === String(user._id)
    );

    const mine = String(post.author?._id) === String(user._id);

    return (
      <article className="post-card" key={post._id}>
        <div className="post-head">
          <button
            className="avatar-button"
            onClick={() => openProfile(post.author.username)}
          >
            <img className="avatar" src={avatar(post.author)} alt="" />
          </button>

          <div className="post-author">
            <button
              onClick={() => openProfile(post.author.username)}
              className="name-button"
            >
              {post.author.name}
            </button>

            <span>
              @{post.author.username} · {dateText(post.createdAt)}
            </span>
          </div>

          <div className="post-head-actions">
            <button
              className="icon-button"
              title={isSaved(post._id) ? 'Remove saved post' : 'Save post'}
              onClick={() => toggleSave(post._id)}
            >
              <Bookmark
                size={18}
                fill={isSaved(post._id) ? 'currentColor' : 'none'}
              />
            </button>

            {mine && (
              <button
                className="icon-button danger-icon"
                title="Delete post"
                onClick={() => deletePost(post._id)}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </div>

        {post.text && <p className="post-text">{post.text}</p>}

        {post.image && (
          <img
            className="post-image"
            src={post.image}
            alt="Post"
            onError={e => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}

        <div className="post-actions">
          <button
            className={liked ? 'action-btn liked' : 'action-btn'}
            onClick={() => toggleLike(post._id)}
          >
            <Heart
              size={19}
              fill={liked ? 'currentColor' : 'none'}
            />
            <span>{post.likes?.length || 0} likes</span>
          </button>

          <span className="action-static">
            <MessageCircle size={19} />
            {post.comments?.length || 0} comments
          </span>
        </div>

        {(post.comments || []).length > 0 && (
          <div className="comments-list">
            {post.comments.slice(-3).map(comment => (
              <p key={comment._id}>
                <strong>
                  @{comment.user?.username || 'user'}
                </strong>{' '}
                {comment.text}
              </p>
            ))}
          </div>
        )}

        <form
          className="comment-form"
          onSubmit={e => addComment(e, post._id)}
        >
          <img
            src={avatar(user)}
            alt=""
            className="mini-avatar"
          />

          <input
            value={commentText[post._id] || ''}
            onChange={e =>
              setCommentText(old => ({
                ...old,
                [post._id]: e.target.value
              }))
            }
            placeholder="Write a comment…"
          />

          <button type="submit" aria-label="Send comment">
            <Send size={17} />
          </button>
        </form>
      </article>
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="wordmark" onClick={() => setPage('feed')}>
          connectly<span>.</span>
        </button>

        <div className="top-search">
          <Search size={17} />
          <input
            placeholder="Search people"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              if (page !== 'people') setPage('people');
            }}
          />
        </div>

        <div className="top-user">
          <button onClick={() => openProfile(user.username)}>
            <img
              src={avatar(user)}
              alt=""
              className="mini-avatar"
            />
            <span>{user.name}</span>
          </button>

          <button
            className="icon-button"
            onClick={logout}
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="side-user">
            <img
              src={avatar(user)}
              alt=""
              className="side-avatar"
            />
            <strong>{user.name}</strong>
            <span>@{user.username}</span>
          </div>

          <nav>
            <button
              className={page === 'feed' ? 'nav-item active' : 'nav-item'}
              onClick={() => setPage('feed')}
            >
              <Home size={19} /> Home Feed
            </button>

            <button
              className={page === 'people' ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setPage('people');
                loadPeople().catch(err => setError(err.message));
              }}
            >
              <Users size={19} /> Discover People
            </button>

            <button
              className={page === 'profile' ? 'nav-item active' : 'nav-item'}
              onClick={() => openProfile(user.username)}
            >
              <UserRound size={19} /> My Profile
            </button>

            <button
              className={page === 'saved' ? 'nav-item active' : 'nav-item'}
              onClick={openSaved}
            >
              <Bookmark size={19} /> Saved Posts
            </button>

            <button
              className={page === 'notifications' ? 'nav-item active' : 'nav-item'}
              onClick={openNotifications}
            >
              <Bell size={19} />
              Notifications
              {unreadCount > 0 && (
                <span className="notification-count">{unreadCount}</span>
              )}
            </button>
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-note">
              Share a moment. Start a conversation. Stay connected.
            </div>

            <button className="logout-link" onClick={logout}>
              <LogOut size={17} /> Log out
            </button>
          </div>
        </aside>

        <main className="main-content">
          {notice && <div className="toast">{notice}</div>}

          {error && (
            <div className="alert error dismiss-alert">
              {error}
              <button onClick={() => setError('')}>
                <X size={16} />
              </button>
            </div>
          )}

          {page === 'feed' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">YOUR COMMUNITY</span>
                  <h1>Home feed</h1>
                  <p className="muted">
                    See what your people are up to today.
                  </p>
                </div>

                <span className="live-pill">
                  <i /> Community is active
                </span>
              </div>

              <form className="composer" onSubmit={createPost}>
                <div className="composer-top">
                  <img
                    src={avatar(user)}
                    alt=""
                    className="avatar"
                  />

                  <textarea
                    value={postText}
                    onChange={e => setPostText(e.target.value)}
                    placeholder={`What's on your mind, ${user.name.split(' ')[0]}?`}
                    rows="2"
                  />
                </div>

                <div className="composer-bottom">
                  <div className="image-url">
                    <ImageIcon size={17} />
                    <input
                      value={postImage}
                      onChange={e => setPostImage(e.target.value)}
                      placeholder="Add an image URL (optional)"
                    />
                  </div>

                  <button
                    className="primary-btn"
                    disabled={!postText.trim() && !postImage.trim()}
                  >
                    <Plus size={17} /> Share post
                  </button>
                </div>
              </form>

              {loading && posts.length === 0 ? (
                <div className="loading">
                  <LoaderCircle className="spin" />
                  Loading your feed…
                </div>
              ) : posts.length ? (
                <div className="post-list">
                  {posts.map(renderPostCard)}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">✦</div>
                  <h3>Your feed is waiting</h3>
                  <p>
                    Be the first to share a moment with your community.
                  </p>
                </div>
              )}
            </>
          )}

          {page === 'people' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">FIND YOUR PEOPLE</span>
                  <h1>Discover people</h1>
                  <p className="muted">
                    Find interesting people and grow your circle.
                  </p>
                </div>
              </div>

              <div className="people-grid">
                {filteredPeople.map(person => (
                  <article className="person-card" key={person._id}>
                    <img
                      src={avatar(person)}
                      alt=""
                      className="person-avatar"
                    />

                    <h3>{person.name}</h3>
                    <span>@{person.username}</span>

                    <p>
                      {person.bio ||
                        'A new member of the Connectly community.'}
                    </p>

                    <div className="person-stats">
                      <strong>{person.followers?.length || 0}</strong>
                      {' '}followers
                    </div>

                    <div className="person-buttons">
                      <button
                        className="outline-btn"
                        onClick={() => openProfile(person.username)}
                      >
                        View profile
                      </button>

                      <button
                        className={
                          isFollowing(person)
                            ? 'following-btn'
                            : 'primary-btn'
                        }
                        onClick={() => followUser(person)}
                      >
                        {isFollowing(person) ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  </article>
                ))}

                {filteredPeople.length === 0 && (
                  <div className="empty-state">
                    <h3>No people found</h3>
                    <p>Try another name or username.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {page === 'profile' && profile && (
            <>
              <section className="profile-cover">
                <div className="profile-info">
                  <img
                    src={avatar(profile)}
                    alt=""
                    className="profile-avatar"
                  />

                  <div className="profile-title">
                    <span className="eyebrow">COMMUNITY MEMBER</span>
                    <h1>{profile.name}</h1>
                    <span>@{profile.username}</span>
                    <p>{profile.bio || 'No bio added yet.'}</p>
                  </div>

                  {String(profile._id) === String(user._id) ? (
                    <button
                      className="outline-btn"
                      onClick={beginEditProfile}
                    >
                      <Pencil size={16} /> Edit profile
                    </button>
                  ) : (
                    <button
                      className={
                        isFollowing(profile)
                          ? 'following-btn'
                          : 'primary-btn'
                      }
                      onClick={() => followUser(profile)}
                    >
                      {isFollowing(profile) ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                <div className="profile-stats">
                  <div>
                    <strong>{profilePosts.length}</strong>
                    <span>Posts</span>
                  </div>

                  <div>
                    <strong>{profile.followers?.length || 0}</strong>
                    <span>Followers</span>
                  </div>

                  <div>
                    <strong>{profile.following?.length || 0}</strong>
                    <span>Following</span>
                  </div>
                </div>
              </section>

              <div className="section-title">
                <h2>Posts</h2>
              </div>

              {profilePosts.length ? (
                <div className="post-list">
                  {profilePosts.map(renderPostCard)}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No posts yet</h3>
                  <p>Shared moments will appear here.</p>
                </div>
              )}
            </>
          )}

          {page === 'saved' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">YOUR COLLECTION</span>
                  <h1>Saved posts</h1>
                  <p className="muted">
                    Posts you have bookmarked for later.
                  </p>
                </div>
              </div>

              {savedPosts.length ? (
                <div className="post-list">
                  {savedPosts.map(renderPostCard)}
                </div>
              ) : (
                <div className="empty-state">
                  <Bookmark size={30} />
                  <h3>No saved posts yet</h3>
                  <p>
                    Use the bookmark icon on a post to save it here.
                  </p>
                </div>
              )}
            </>
          )}

          {page === 'notifications' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">STAY UPDATED</span>
                  <h1>Notifications</h1>
                  <p className="muted">
                    See likes, comments and new followers.
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button className="outline-btn" onClick={markAllRead}>
                    <CheckCheck size={17} /> Mark all as read
                  </button>
                )}
              </div>

              <div className="notification-list">
                {notifications.length ? (
                  notifications.map(notification => (
                    <article
                      className={
                        notification.isRead
                          ? 'notification-card'
                          : 'notification-card unread'
                      }
                      key={notification._id}
                    >
                      <img
                        src={avatar(notification.sender)}
                        alt=""
                        className="mini-avatar"
                      />

                      <div className="notification-content">
                        <p>
                          <strong>
                            {notification.sender?.name || 'Someone'}
                          </strong>{' '}
                          {notification.message ||
                            'interacted with your account.'}
                        </p>

                        <span>
                          {dateText(notification.createdAt)}
                        </span>
                      </div>

                      <button
                        className="icon-button danger-icon"
                        title="Delete notification"
                        onClick={() =>
                          deleteNotification(notification._id)
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </article>
                  ))
                ) : (
                  <div className="empty-state">
                    <Bell size={30} />
                    <h3>You're all caught up!</h3>
                    <p>New notifications will appear here.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {page === 'edit' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">MAKE IT YOURS</span>
                  <h1>Edit profile</h1>
                  <p className="muted">
                    Update how people see you in the community.
                  </p>
                </div>
              </div>

              <form
                className="edit-card stack-form"
                onSubmit={saveProfile}
              >
                <label>
                  Display name
                  <input
                    required
                    maxLength="60"
                    value={editForm.name}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        name: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Bio
                  <textarea
                    maxLength="180"
                    rows="3"
                    value={editForm.bio}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        bio: e.target.value
                      })
                    }
                    placeholder="Tell people a little about yourself"
                  />
                </label>

                <label>
                  Profile image URL
                  <input
                    value={editForm.avatar}
                    onChange={e =>
                      setEditForm({
                        ...editForm,
                        avatar: e.target.value
                      })
                    }
                    placeholder="https://example.com/photo.jpg"
                  />
                </label>

                <div className="edit-actions">
                  <button
                    type="button"
                    className="outline-btn"
                    onClick={() => openProfile(user.username)}
                  >
                    Cancel
                  </button>

                  <button className="primary-btn">
                    Save changes
                  </button>
                </div>
              </form>
            </>
          )}
        </main>

        <aside className="rightbar">
          <div className="right-card">
            <div className="right-card-heading">
              <div>
                <span className="eyebrow">GROW YOUR CIRCLE</span>
                <h3>People to follow</h3>
              </div>

              <button onClick={() => setPage('people')}>
                See all
              </button>
            </div>

            {people.slice(0, 5).map(person => (
              <div className="suggestion" key={person._id}>
                <button onClick={() => openProfile(person.username)}>
                  <img
                    src={avatar(person)}
                    alt=""
                    className="mini-avatar"
                  />
                </button>

                <div className="suggestion-info">
                  <strong>{person.name}</strong>
                  <span>@{person.username}</span>
                </div>

                <button
                  className="follow-small"
                  onClick={() => followUser(person)}
                >
                  {isFollowing(person) ? '✓' : '+'}
                </button>
              </div>
            ))}

            {people.length === 0 && (
              <p className="muted small-text">
                New members will show up here.
              </p>
            )}
          </div>

          <div className="right-quote">
            <span>“</span>
            <p>Great things happen when people connect.</p>
            <small>THE CONNECTLY COMMUNITY</small>
          </div>

          <div className="copyright">
            © 2026 Connectly · Built to bring people together
          </div>
        </aside>
      </div>
    </div>
  );
}