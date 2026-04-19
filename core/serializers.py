from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Profile, Follow, Post, Comment, Like

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']

class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = Profile
        fields = ['id', 'username', 'bio', 'avatar']

class CommentSerializer(serializers.ModelSerializer):
    author_username = serializers.ReadOnlyField(source='author.username')
    author_avatar = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ['id', 'post', 'author_username', 'author_avatar', 'text', 'created_at']
        read_only_fields = ['post']

    def get_author_avatar(self, obj):
        try:
            if obj.author.profile.avatar:
                request = self.context.get('request')
                if request:
                    return request.build_absolute_uri(obj.author.profile.avatar.url)
                return obj.author.profile.avatar.url
        except Exception:
            pass
        return None

class PostSerializer(serializers.ModelSerializer):
    author_username = serializers.ReadOnlyField(source='author.username')
    author_avatar = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ['id', 'author_username', 'author_avatar', 'content', 'image', 'created_at', 'likes_count', 'comments_count', 'is_liked']

    def get_author_avatar(self, obj):
        try:
            if obj.author.profile.avatar:
                request = self.context.get('request')
                if request:
                    return request.build_absolute_uri(obj.author.profile.avatar.url)
                return obj.author.profile.avatar.url
        except Exception:
            pass
        return None

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(post=obj, user=request.user).exists()
        return False
