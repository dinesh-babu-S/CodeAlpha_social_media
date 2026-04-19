from rest_framework import viewsets, permissions, status, generics
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.authtoken.models import Token
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.db.models import Q
from .models import Profile, Follow, Post, Comment, Like
from .serializers import UserSerializer, ProfileSerializer, PostSerializer, CommentSerializer

class AuthViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['post'])
    def register(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        email = request.data.get('email', '')

        if not username or not password:
            return Response({'error': 'Username and password required'}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(username=username, email=email, password=password)
        Profile.objects.create(user=user)
        token, _ = Token.objects.get_or_create(user=user)
        
        return Response({'token': token.key, 'user': UserSerializer(user).data}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def login(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        user = authenticate(username=username, password=password)
        if user:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({'token': token.key, 'user': UserSerializer(user).data})
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_400_BAD_REQUEST)

class UserProfileViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    lookup_field = 'username'

    def get_queryset(self):
        queryset = User.objects.all()
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(username__icontains=search)
        return queryset

    def get_permissions(self):
        if self.action in ['retrieve', 'list']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=['get', 'put', 'patch'])
    def profile(self, request, username=None):
        user = self.get_object()
        profile = getattr(user, 'profile', None)
        if not profile:
            profile = Profile.objects.create(user=user)

        if request.method == 'GET':
            serializer = ProfileSerializer(profile, context={'request': request})
            data = dict(serializer.data)
            data['followers_count'] = user.followers.count()
            data['following_count'] = user.following.count()
            data['posts_count'] = user.posts.count()
            data['is_following'] = False
            if request.user.is_authenticated and request.user != user:
                data['is_following'] = Follow.objects.filter(follower=request.user, following=user).exists()
            return Response(data)

        if request.user != user:
            return Response(status=status.HTTP_403_FORBIDDEN)

        serializer = ProfileSerializer(profile, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def follow(self, request, username=None):
        user_to_follow = self.get_object()
        if request.user == user_to_follow:
            return Response({'error': 'Cannot follow yourself'}, status=status.HTTP_400_BAD_REQUEST)

        follow_obj, created = Follow.objects.get_or_create(follower=request.user, following=user_to_follow)
        if not created:
            follow_obj.delete()
            return Response({'status': 'unfollowed'})
        return Response({'status': 'followed'})

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    def get_queryset(self):
        # Allow passing ?feed=true to get a global timeline
        if self.request.query_params.get('feed') == 'true':
            return Post.objects.all().order_by('-created_at')
        # Allow passing ?user=username
        username = self.request.query_params.get('user')
        if username:
            return Post.objects.filter(author__username=username).order_by('-created_at')
        return super().get_queryset().order_by('-created_at')

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        post = self.get_object()
        like_obj, created = Like.objects.get_or_create(post=post, user=request.user)
        if not created:
            like_obj.delete()
            return Response({'status': 'unliked', 'likes_count': post.likes.count()})
        return Response({'status': 'liked', 'likes_count': post.likes.count()})

    @action(detail=True, methods=['get', 'post'])
    def comments(self, request, pk=None):
        post = self.get_object()
        if request.method == 'GET':
            comments = post.comments.all()
            serializer = CommentSerializer(comments, many=True, context={'request': request})
            return Response(serializer.data)
        
        # POST
        if not request.user.is_authenticated:
            return Response(status=status.HTTP_401_UNAUTHORIZED)
        serializer = CommentSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(post=post, author=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
